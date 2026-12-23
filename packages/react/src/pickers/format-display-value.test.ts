import { gregory } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import type { LocaleData } from '@lunisolar-picker/core';
import { en } from '@lunisolar-picker/core/locales/en';
import { ja } from '@lunisolar-picker/core/locales/ja';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { describe, expect, it } from 'vitest';
import type { PickerSettings } from '../index';
import { epochDayAt, FIXED_TODAY } from '../testing/korean-fixture';
import { formatDisplayDate, formatDisplayRange } from './format-display-value';

const KOREAN_SETTINGS: PickerSettings = {
  calendarKey: 'gregory,dangi',
  calendars: [gregory, dangi],
  locale: ko,
  timeZone: 'Asia/Seoul',
  todayEpochDay: epochDayAt(FIXED_TODAY),
  weekStartsOn: 0,
};

describe('formatDisplayDate', () => {
  it('writes the value in field order with the given separator', () => {
    expect(formatDisplayDate('2026-10-20', KOREAN_SETTINGS, '-')).toBe('2026-10-20');
  });

  it('names the calendar of a lunar value so that it is not read as a solar date', () => {
    expect(formatDisplayDate('1990-05-05[u-ca=dangi]', KOREAN_SETTINGS)).toBe('음력 1990. 04. 11');
    expect(formatDisplayDate('1990-06-23[u-ca=dangi]', KOREAN_SETTINGS)).toBe('음력 1990. 윤05. 01');
  });

  it.each<[LocaleData, string]>([
    [en, 'Lunar 04/11/1990'],
    [ja, '旧暦 1990/04/11'],
  ])('names the calendar in the words of locale $id', (locale, expected) => {
    expect(formatDisplayDate('1990-05-05[u-ca=dangi]', { ...KOREAN_SETTINGS, locale })).toBe(expected);
  });

  it.each([null, undefined, '', '2026-02-30', '2026-10-20[u-ca=chinese]'])('shows nothing for %s', (value) => {
    expect(formatDisplayDate(value, KOREAN_SETTINGS)).toBe('');
  });
});

describe('formatDisplayRange', () => {
  it('joins both ends with the locale range separator', () => {
    expect(formatDisplayRange({ start: '2026-10-01', end: '2026-10-20' }, KOREAN_SETTINGS, '-')).toBe(
      '2026-10-01 ~ 2026-10-20',
    );
  });

  it('names the calendar on both ends of a lunar range', () => {
    const range = { start: '2026-10-14[u-ca=dangi]', end: '2026-10-20[u-ca=dangi]' };

    expect(formatDisplayRange(range, KOREAN_SETTINGS)).toBe('음력 2026. 09. 04 ~ 음력 2026. 09. 10');
  });

  it('shows only the start of an open-ended range', () => {
    expect(formatDisplayRange({ start: '2026-10-01', end: null }, KOREAN_SETTINGS, '-')).toBe('2026-10-01');
  });
});
