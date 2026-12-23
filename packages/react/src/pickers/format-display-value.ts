import { gregory, parseDate } from '@lunisolar-picker/calendar';
import { findCalendar, formatDateForField } from '@lunisolar-picker/core';
import type { DateRangeInput, PickerSettings } from '../index';

export const formatDisplayDate = (
  value: string | null | undefined,
  settings: PickerSettings,
  separator?: string,
): string => {
  if (!value) return '';
  const parsed = parseDate(value, { calendars: settings.calendars });
  if (!parsed.isOk) return '';
  const calendar = findCalendar(settings.calendars, parsed.value.calendar);
  const text = formatDateForField(parsed.value.epochDay, calendar, settings.locale, separator);
  // Goal: 숫자만 적은 음력 날짜가 양력으로 읽히지 않게 함. 값이 양력이 아니면 역법은 늘 둘 이상이라 역법이 하나인 앱의 글은 그대로임
  return calendar.id === gregory.id ? text : `${settings.locale.calendarNames[calendar.id]} ${text}`;
};

export const formatDisplayRange = (
  value: DateRangeInput | null | undefined,
  settings: PickerSettings,
  separator?: string,
): string => {
  if (!value) return '';
  const start = formatDisplayDate(value.start, settings, separator);
  const end = formatDisplayDate(value.end, settings, separator);
  return end ? `${start}${settings.locale.rangeSeparator}${end}` : start;
};
