import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type AnniversaryOptions, listAnniversaries, nextAnniversary } from './anniversary';
import { dangi } from './dangi';
import { brandEpochDay } from './epoch-day';
import { LunisolarPickerError } from './errors';
import { gregory } from './gregorian';
import { parseMonthCode } from './month-code';
import { unwrapOk } from './testing/unwrap-result';
import { epochDayOf, formatDate, parseDate } from './values/date-string';

const calendars = [dangi];
const LEAP_FIFTH_MONTH_FIRST_DAY = '1990-06-23[u-ca=dangi]';
const EIGHTH_MONTH_THIRTIETH_DAY = '1990-10-18[u-ca=dangi]';
const LEAP_FIFTH_MONTH_THIRTIETH_DAY = '1933-07-22[u-ca=dangi]';
const TWELFTH_MONTH_FIRST_DAY = '2021-01-13[u-ca=dangi]';
const TWELFTH_MONTH_THIRTIETH_DAY = '2021-02-11[u-ca=dangi]';

const nextDayOf = (value: string, options: Omit<AnniversaryOptions, 'calendars'>) =>
  unwrapOk(nextAnniversary(value, { calendars, ...options })).value;

const daysOf = (value: string, options: Omit<AnniversaryOptions, 'calendars'> & { readonly count: number }) =>
  unwrapOk(listAnniversaries(value, { calendars, ...options })).anniversaries.map((anniversary) => anniversary.value);

describe('anniversary', () => {
  describe('leap month birthdays', () => {
    it('moves to the regular month only in years without that leap month', () => {
      expect(listAnniversaries(LEAP_FIFTH_MONTH_FIRST_DAY, { calendars, from: '2026-12-23', count: 4 })).toEqual({
        isOk: true,
        value: {
          anniversaries: [
            { value: '2027-06-05[u-ca=dangi]', year: 2027, moveReasons: ['no-leap-month'] },
            { value: '2028-06-23[u-ca=dangi]', year: 2028, moveReasons: [] },
            { value: '2029-06-12[u-ca=dangi]', year: 2029, moveReasons: ['no-leap-month'] },
            { value: '2030-06-01[u-ca=dangi]', year: 2030, moveReasons: ['no-leap-month'] },
          ],
          stoppedBy: null,
        },
      });
    });

    it('keeps only years with the leap month when asked to skip, and reports where the calendar data ends', () => {
      const list = unwrapOk(
        listAnniversaries(LEAP_FIFTH_MONTH_FIRST_DAY, {
          calendars,
          from: '2026-12-23',
          count: 4,
          leapMonth: 'skip',
        }),
      );

      expect(list.anniversaries.map((anniversary) => anniversary.value)).toEqual([
        '2028-06-23[u-ca=dangi]',
        '2039-06-22[u-ca=dangi]',
        '2047-06-23[u-ca=dangi]',
      ]);
      expect(list.stoppedBy).toBe('outside-calendar-range');
    });

    it('gives both reasons when the regular month is also a day short', () => {
      expect(nextAnniversary(LEAP_FIFTH_MONTH_THIRTIETH_DAY, { calendars, from: '2027-01-01' })).toEqual({
        isOk: true,
        value: { value: '2027-07-03[u-ca=dangi]', year: 2027, moveReasons: ['no-leap-month', 'no-such-day'] },
      });
    });
  });

  describe('days a month does not have', () => {
    it.each([
      ['previous-day', '2027-09-29[u-ca=dangi]'],
      ['next-day', '2027-09-30[u-ca=dangi]'],
      ['skip', '2029-10-07[u-ca=dangi]'],
    ] as const)('resolves lunar day 30 with %s', (missingDay, expected) => {
      expect(nextDayOf(EIGHTH_MONTH_THIRTIETH_DAY, { from: '2027-01-01', missingDay })).toBe(expected);
    });

    it.each([
      ['previous-day', '2025-02-28'],
      ['next-day', '2025-03-01'],
      ['skip', '2028-02-29'],
    ] as const)('resolves solar 29 February with %s', (missingDay, expected) => {
      expect(unwrapOk(nextAnniversary('2024-02-29', { from: '2025-01-01', missingDay })).value).toBe(expected);
    });

    it('uses the previous day unless told otherwise', () => {
      expect(unwrapOk(nextAnniversary('2024-02-29', { from: '2025-01-01' }))).toEqual({
        value: '2025-02-28',
        year: 2025,
        moveReasons: ['no-such-day'],
      });
    });
  });

  describe('starting day', () => {
    it('returns the anniversary that falls on the starting day itself', () => {
      expect(nextDayOf(LEAP_FIFTH_MONTH_FIRST_DAY, { from: '2027-06-05' })).toBe('2027-06-05[u-ca=dangi]');
      expect(nextDayOf(LEAP_FIFTH_MONTH_FIRST_DAY, { from: '2027-06-06' })).toBe('2028-06-23[u-ca=dangi]');
    });

    it('starts from the date itself when asked about earlier days', () => {
      expect(daysOf('1990-05-05', { from: '1850-01-01', count: 2 })).toEqual(['1990-05-05', '1991-05-05']);
      expect(nextDayOf(LEAP_FIFTH_MONTH_FIRST_DAY, { from: '1850-01-01' })).toBe(LEAP_FIFTH_MONTH_FIRST_DAY);
    });
  });

  describe('year boundary', () => {
    it('finds a lunar 12th month birthday early in the following solar year', () => {
      expect(daysOf(TWELFTH_MONTH_FIRST_DAY, { from: '2027-01-01', count: 3 })).toEqual([
        '2027-01-08[u-ca=dangi]',
        '2027-12-28[u-ca=dangi]',
        '2029-01-15[u-ca=dangi]',
      ]);
    });

    it('keeps a day that moved from the end of one lunar year onto the next lunar new year', () => {
      const options = { calendars, missingDay: 'next-day' } as const;

      expect(nextAnniversary(TWELFTH_MONTH_THIRTIETH_DAY, { ...options, from: '2029-02-13' })).toEqual({
        isOk: true,
        value: { value: '2029-02-13[u-ca=dangi]', year: 2028, moveReasons: ['no-such-day'] },
      });
    });
  });

  describe('end of the calendar data', () => {
    it('returns the last known day and then reports the end instead of an empty success', () => {
      const lastKnownDay = '2051-01-12[u-ca=dangi]';

      expect(nextDayOf(lastKnownDay, { from: '2051-01-12' })).toBe(lastKnownDay);
      expect(nextAnniversary(lastKnownDay, { calendars, from: '2051-01-13' })).toEqual({
        isOk: false,
        error: 'outside-calendar-range',
      });
    });

    it('does not mistake the unpublished 12th month of 2050 for a year without that month', () => {
      expect(listAnniversaries(TWELFTH_MONTH_FIRST_DAY, { calendars, from: '2050-06-01', count: 1 })).toEqual({
        isOk: true,
        value: { anniversaries: [], stoppedBy: 'outside-calendar-range' },
      });
    });

    it('reports the end when the starting day is already past it', () => {
      expect(listAnniversaries(LEAP_FIFTH_MONTH_FIRST_DAY, { calendars, from: '2060-01-01', count: 5 })).toEqual({
        isOk: true,
        value: { anniversaries: [], stoppedBy: 'outside-calendar-range' },
      });
    });
  });

  describe('rejected input', () => {
    it('rejects a lunar value when its calendar was not provided', () => {
      const expected = { isOk: false, error: 'invalid-date' };

      expect(nextAnniversary(LEAP_FIFTH_MONTH_FIRST_DAY, { from: '2026-12-23' })).toEqual(expected);
      expect(listAnniversaries(LEAP_FIFTH_MONTH_FIRST_DAY, { from: '2026-12-23', count: 3 })).toEqual(expected);
    });

    it.each([
      ['2026-02-30', '2026-12-23'],
      ['2024-02-29', '2026-02-30'],
    ])('rejects value %s from %s because one of them is not a date', (value, from) => {
      expect(nextAnniversary(value, { from })).toEqual({ isOk: false, error: 'invalid-date' });
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('throws for count %s', (count) => {
      expect(() => listAnniversaries('2024-02-29', { from: '2026-12-23', count })).toThrow(LunisolarPickerError);
    });
  });

  it('lists days in order without repeats and changes month or day only when it says so', () => {
    const anniversaryQuery = fc.record({
      calendar: fc.constantFrom(dangi, gregory),
      count: fc.integer({ min: 1, max: 40 }),
      leapMonth: fc.constantFrom('regular', 'skip'),
      missingDay: fc.constantFrom('previous-day', 'next-day', 'skip'),
      originDay: fc.integer(dangi.supportedRange),
      startDay: fc.integer(dangi.supportedRange),
    });

    fc.assert(
      fc.property(anniversaryQuery, ({ calendar, originDay, startDay, ...options }) => {
        const value = unwrapOk(formatDate(brandEpochDay(originDay), calendar));
        const from = unwrapOk(formatDate(brandEpochDay(startDay)));
        const origin = unwrapOk(parseDate(value, { calendars }));
        const { anniversaries, stoppedBy } = unwrapOk(listAnniversaries(value, { calendars, from, ...options }));
        const epochDays = anniversaries.map((anniversary) => epochDayOf(anniversary.value));

        expect(epochDays).toEqual([...new Set(epochDays)].sort((first, second) => first - second));
        expect(epochDays.every((epochDay) => epochDay >= Math.max(originDay, startDay))).toBe(true);
        expect(anniversaries.length === options.count).toBe(stoppedBy === null);
        for (const anniversary of anniversaries) {
          const { day, monthCode, year } = unwrapOk(parseDate(anniversary.value, { calendars }));
          const isSameMonthAndDay = monthCode === origin.monthCode && day === origin.day;
          expect(isSameMonthAndDay).toBe(anniversary.moveReasons.length === 0);
          if (isSameMonthAndDay) expect(year).toBe(anniversary.year);
          if (anniversary.moveReasons.join() === 'no-leap-month') {
            expect(monthCode).toBe(origin.monthCode.slice(0, -1));
            expect(parseMonthCode(origin.monthCode).isLeapMonth).toBe(true);
          }
        }
      }),
    );
  });
});
