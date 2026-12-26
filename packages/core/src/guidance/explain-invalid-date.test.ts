import { type CalendarSystem, gregory } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { describe, expect, it } from 'vitest';
import kasiData from '../../../calendar/data/kasi-dangi-months.json';
import { type DateConstraints, resolveConstraints } from '../constraints/resolve-constraints';
import { type DateEntry, explainInvalidDate, type InvalidDateExplanation } from './explain-invalid-date';

const FIRST_LUNAR_DAY = { year: 1900, monthCode: 'M01', day: 1 } as const;
const LAST_LUNAR_DAY = { year: 2050, monthCode: 'M11', day: 30 } as const;

type EntryNumbers = readonly [number, number, number, ('leap' | undefined)?];

const explain = (
  calendar: CalendarSystem,
  [year, month, day, leap]: EntryNumbers,
  constraints: DateConstraints = {},
): InvalidDateExplanation | null => {
  const entry: DateEntry = { day, isLeapMonth: leap === 'leap', month, year };
  return explainInvalidDate({
    calendar,
    constraints: resolveConstraints(constraints, gregory, [gregory, dangi]),
    entry,
  });
};

describe('explainInvalidDate', () => {
  it('names a leap month the year does not have and offers the regular month', () => {
    expect(explain(dangi, [2024, 2, 15, 'leap'])).toEqual({
      cause: 'missing-leap-month',
      nearest: { year: 2024, monthCode: 'M02', day: 15 },
    });
  });

  it('also moves the day when the regular month is shorter', () => {
    expect(explain(dangi, [1991, 7, 30, 'leap'])).toEqual({
      cause: 'missing-leap-month',
      nearest: { year: 1991, monthCode: 'M07', day: 29 },
    });
  });

  it('names the last day of every 29-day lunar month KASI lists', () => {
    const shortMonths = kasiData.monthStarts.filter((start) => start.lunarYear >= 1900 && start.days === 29);
    expect(shortMonths.length).toBeGreaterThan(0);
    for (const { isLeapMonth, lunarMonth, lunarYear } of shortMonths) {
      expect(explain(dangi, [lunarYear, lunarMonth, 30, isLeapMonth ? 'leap' : undefined])).toMatchObject({
        cause: 'past-month-end',
        lastDay: 29,
        nearest: { year: lunarYear, day: 29 },
      });
    }
  });

  it.each([
    [2026, 28],
    [2028, 29],
  ])('names the last day of solar February %i', (year, lastDay) => {
    expect(explain(gregory, [year, 2, 30])).toEqual({
      cause: 'past-month-end',
      lastDay,
      nearest: { year, monthCode: 'M02', day: lastDay },
    });
  });

  it('names min and max in the calendar of the entry', () => {
    const constraints = { min: '1990-05-24', max: '2026-10-14' };

    expect(explain(dangi, [1990, 4, 1], constraints)).toEqual({
      cause: 'before-min',
      first: { year: 1990, monthCode: 'M05', day: 1 },
      last: { year: 2026, monthCode: 'M09', day: 4 },
    });
    expect(explain(gregory, [2026, 10, 15], constraints)).toEqual({
      cause: 'after-max',
      first: { year: 1990, monthCode: 'M05', day: 24 },
      last: { year: 2026, monthCode: 'M10', day: 14 },
    });
  });

  it.each<[string, readonly [number, number, number]]>([
    ['before the lunar table', [1899, 12, 1]],
    ['after the lunar table', [2060, 1, 1]],
    ['in the last year, past its known months', [2050, 12, 1]],
  ])('names both ends of the calendar for a year %s', (_, numbers) => {
    expect(explain(dangi, numbers)).toEqual({
      cause: 'outside-calendar-range',
      first: FIRST_LUNAR_DAY,
      last: LAST_LUNAR_DAY,
    });
  });

  it('narrows the ends of the calendar to min and max', () => {
    expect(explain(dangi, [1850, 1, 1], { min: '1990-05-24' })).toEqual({
      cause: 'outside-calendar-range',
      first: { year: 1990, monthCode: 'M05', day: 1 },
      last: LAST_LUNAR_DAY,
    });
  });

  it.each<[string, DateConstraints]>([
    ['before min', { min: '2024-03-25' }],
    ['after max', { max: '2024-03-23' }],
    ['disabled', { isDateDisabled: (date) => date.startsWith('2024-03-24') }],
  ])('offers no nearest day that is %s', (_, constraints) => {
    expect(explain(dangi, [2024, 2, 15, 'leap'], constraints)).toEqual({ cause: 'missing-leap-month', nearest: null });
  });

  it('offers no other month where the lunar table ends', () => {
    expect(explain(dangi, [2050, 12, 1, 'leap'])).toEqual({ cause: 'missing-leap-month', nearest: null });
  });

  it.each<[string, CalendarSystem, EntryNumbers, DateConstraints?]>([
    ['a date that can be chosen', dangi, [1990, 5, 1, 'leap']],
    ['a disabled date', gregory, [2026, 10, 14], { isDateDisabled: () => true }],
    ['a month number no calendar has', gregory, [1990, 13, 1]],
    ['a zero', dangi, [1990, 5, 0]],
    ['a min after max', gregory, [2026, 10, 14], { min: '2027-01-01', max: '2026-01-01' }],
  ])('has nothing to add for %s', (_, calendar, numbers, constraints) => {
    expect(explain(calendar, numbers, constraints)).toBeNull();
  });
});
