import { parseDate, weekdayOf } from '@lunisolar-picker/calendar';
import { toWeekday } from '@lunisolar-picker/core';
import { type HTMLAttributes, type ReactElement, useContext } from 'react';
import { partAttributes } from '../contract/data-attributes';
import { type PickerSettings, usePickerSettings } from '../index';
import { PickerDateContext } from './picker-date';

export interface CounterpartDateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  // Goal: picker 밖에서 저장된 값을 보일 때 씀. 주지 않으면 hint가 놓인 picker에 지금 보이는 날을 따름
  readonly value?: string | null | undefined;
}

// Goal: 가족이 말한 날이나 주민등록 생일과 맞는지 저장 전에 눈으로 맞춰 보게, 같은 날을 다른 역법으로 적음
// Constraint: 적을 날이 없어도 빈 줄을 둠. 글이 바뀐 것만 읽는 낭독기가 첫 날짜도 읽고, 아래의 확인 버튼 자리가 움직이지 않음
// Constraint: 휠은 멈춘 항목만 값으로 확정하므로 굴리는 동안에는 글이 바뀌지 않아 낭독기도 조용함
export const CounterpartDate = ({ value, ...domProps }: CounterpartDateProps): ReactElement => {
  const picker = useContext(PickerDateContext);
  const providedSettings = usePickerSettings({});
  return (
    <div aria-live="polite" {...domProps} {...partAttributes('counterpart-date')}>
      {describeCounterpart(value === undefined ? picker?.value : value, picker?.settings ?? providedSettings)}
    </div>
  );
};

const describeCounterpart = (
  value: string | null | undefined,
  { calendars, locale }: Pick<PickerSettings, 'calendars' | 'locale'>,
): string => {
  const parsed = value ? parseDate(value, { calendars }) : null;
  if (!parsed?.isOk) return '';
  const { calendar: calendarId, epochDay } = parsed.value;
  const counterpart = calendars.find((calendar) => calendar.id !== calendarId);
  const fields = counterpart?.fromEpochDay(epochDay);
  if (!counterpart || !fields?.isOk) return '';
  const label = locale.formatDayLabel(fields.value, toWeekday(weekdayOf(epochDay)), counterpart.id);
  const calendarName = locale.calendarNames[counterpart.id];
  // Constraint: 로케일의 날짜 글이 음력에는 이미 역법 이름을 넣으므로 두 번 붙이지 않음
  return label.includes(calendarName) ? label : `${calendarName} ${label}`;
};
