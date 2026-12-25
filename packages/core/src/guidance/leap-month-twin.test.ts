import { type CalendarSystem, type DateFields, gregory, toMonthCode } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { describe, expect, it } from 'vitest';
import kasiData from '../../../calendar/data/kasi-dangi-months.json';
import { leapMonthTwinOf } from './leap-month-twin';

// Constraint: 음력 표는 1900년 정월부터라 그 앞의 KASI 기록은 역법이 다루지 않음 (ADR-0002)
const FIRST_LUNAR_YEAR = 1900;
const monthStarts = kasiData.monthStarts.filter((start) => start.lunarYear >= FIRST_LUNAR_YEAR);
const leapPairs = monthStarts
  .filter((start) => start.isLeapMonth)
  .map((leap) => {
    const regular = monthStarts.find(
      (start) => !start.isLeapMonth && start.lunarYear === leap.lunarYear && start.lunarMonth === leap.lunarMonth,
    );
    if (!regular) throw new Error(`KASI lists no regular month for leap ${leap.lunarYear}-${leap.lunarMonth}`);
    return { leap, regular };
  });

const isoDateOf = (calendar: CalendarSystem, fields: DateFields | null): string | null => {
  const epochDay = fields && calendar.toEpochDay(fields);
  return epochDay?.isOk ? new Date(epochDay.value * 86_400_000).toISOString().slice(0, 10) : null;
};

describe('leapMonthTwinOf', () => {
  it('pairs every leap month KASI lists with its regular month, in both directions', () => {
    expect(leapPairs).toHaveLength(56);
    for (const { leap, regular } of leapPairs) {
      const inLeap = { year: leap.lunarYear, monthCode: toMonthCode(leap.lunarMonth, true), day: 1 };
      const inRegular = { year: leap.lunarYear, monthCode: toMonthCode(leap.lunarMonth, false), day: 1 };

      expect(isoDateOf(dangi, leapMonthTwinOf(dangi, inRegular))).toBe(leap.solarStart);
      expect(isoDateOf(dangi, leapMonthTwinOf(dangi, inLeap))).toBe(regular.solarStart);
    }
  });

  it('pairs only the days both months have', () => {
    for (const { leap, regular } of leapPairs) {
      for (const [from, to] of [
        [leap, regular],
        [regular, leap],
      ] as const) {
        const lastDay = {
          year: from.lunarYear,
          monthCode: toMonthCode(from.lunarMonth, from.isLeapMonth),
          day: from.days,
        };
        const twin = { ...lastDay, monthCode: toMonthCode(to.lunarMonth, to.isLeapMonth) };

        expect(leapMonthTwinOf(dangi, lastDay)).toEqual(from.days <= to.days ? twin : null);
      }
    }
  });

  it.each<[string, CalendarSystem, DateFields]>([
    ['a month without a leap month', dangi, { year: 1990, monthCode: 'M04', day: 1 }],
    ['the same month in a year without a leap month', dangi, { year: 1991, monthCode: 'M05', day: 1 }],
    ['a solar date', gregory, { year: 1990, monthCode: 'M05', day: 1 }],
    ['a leap month the year does not have', dangi, { year: 1990, monthCode: 'M04L', day: 1 }],
    ['a year outside the lunar table', dangi, { year: 2060, monthCode: 'M05', day: 1 }],
  ])('finds nothing for %s', (_, calendar, fields) => {
    expect(leapMonthTwinOf(calendar, fields)).toBeNull();
  });
});
