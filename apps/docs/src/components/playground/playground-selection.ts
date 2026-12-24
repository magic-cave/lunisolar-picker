import {
  addDays,
  type DateRangeValue,
  type DateString,
  epochDayOf,
  formatDate,
  gregory,
} from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';

const WEEK_EXTRA_DAYS = 6;

// Goal: 하루를 고르는 모양과 기간이 같은 날을 나눠 씀. 기간은 그 날에서 시작해 extraDays만큼 더 이어짐
export interface Selection {
  readonly day: DateString | null;
  readonly extraDays: number;
}

// Goal: 음력 1990년 윤5월 1일. 윤달이 있는 해에만 윤달이 나오는 것을 처음부터 보임
export const INITIAL_SELECTION: Selection = {
  day: '1990-06-23[u-ca=dangi]' as DateString, // as: brand — 정규 형식의 고정 값
  extraDays: WEEK_EXTRA_DAYS,
};

export const selectDay = (selection: Selection, day: DateString | null): Selection => ({ ...selection, day });

export const selectRange = (selection: Selection, range: DateRangeValue | null): Selection => {
  if (range === null) return { ...selection, day: null };
  const { end, start } = range;
  return { day: start, extraDays: end === null ? 0 : epochDayOf(end) - epochDayOf(start) };
};

// Constraint: 음력 표가 끝나는 2051-01-12 뒤의 끝 날은 음력으로 적을 수 없으므로 시작한 날 하루로 둠
export const rangeOf = ({ day, extraDays }: Selection): DateRangeValue | null => {
  if (day === null) return null;
  const end = addDays(day, extraDays, { calendars: [dangi] });
  return { start: day, end: end.isOk ? end.value : day };
};

// Goal: 같은 날을 음력이나 양력 값으로 다시 적음. 음력 표 밖의 날은 양력 값으로 남김
export const writeInCalendar = (selection: Selection, isLunar: boolean): Selection => {
  if (selection.day === null) return selection;
  const rewritten = formatDate(epochDayOf(selection.day), isLunar ? dangi : gregory);
  return rewritten.isOk ? { ...selection, day: rewritten.value } : selection;
};
