import { type CalendarSystem, type DateFields, toMonthCode } from '@lunisolar-picker/calendar';
import type { ResolvedConstraints } from '../constraints/resolve-constraints';
import { dayReasons } from '../constraints/validate';
import { boundsFor, constrainDateFields, fieldsOf } from '../grid/calendar-math';

const LAST_MONTH_NUMBER = 12;
// Goal: 'M05L'에서 윤달 표시를 뗀 'M05'의 길이
const REGULAR_MONTH_CODE_LENGTH = 3;

export interface DateEntry {
  readonly day: number;
  // Constraint: 윤달이 아예 없는 역법(양력)에 붙여넣은 음력 글의 윤달 표시는 부르는 쪽이 hasLeapMonths로 거름. 평달로 바꾸라고 권하면 다른 날이 됨
  readonly isLeapMonth: boolean;
  readonly month: number;
  readonly year: number;
}

export interface InvalidDateInput {
  readonly calendar: CalendarSystem;
  readonly constraints: ResolvedConstraints;
  // Goal: 그 역법에 없는 날일 수도 있는, 사용자가 넣은 숫자 그대로
  readonly entry: DateEntry;
}

// Goal: 공개 이유 코드(ValidationReason)를 늘리지 않고, 사용자에게 무엇이 문제이고 어느 날이 가까운지 말할 재료를 줌
// Constraint: nearest는 고를 수 있는 날일 때만 있음. 막힌 날을 권하면 눌러도 다시 무효가 됨
export type InvalidDateExplanation =
  | { readonly cause: 'missing-leap-month'; readonly nearest: DateFields | null }
  | {
      readonly cause: 'after-max' | 'before-min' | 'outside-calendar-range';
      // Goal: min·max와 역법 범위가 겹치는, 고를 수 있는 첫날과 마지막 날
      readonly first: DateFields;
      readonly last: DateFields;
    }
  | { readonly cause: 'past-month-end'; readonly lastDay: number; readonly nearest: DateFields | null };

// Goal: 이유 코드보다 더 말할 것이 없으면(맞는 날, 막힌 날, 날짜로 읽을 수 없는 숫자) null. 그때는 로케일의 validation 문구를 씀
export const explainInvalidDate = ({
  calendar,
  constraints,
  entry,
}: InvalidDateInput): InvalidDateExplanation | null => {
  const { day, isLeapMonth, month, year } = entry;
  if (Math.min(day, month, year) < 1 || month > LAST_MONTH_NUMBER) return null;
  const monthCode = toMonthCode(month, isLeapMonth);
  const fields: DateFields = { day, monthCode, year };
  const epochDay = calendar.toEpochDay(fields);
  // Constraint: 역법이 날을 찾지 못하는 까닭은 없는 날(invalid-date)과 표의 범위 밖 둘뿐임
  if (epochDay.isOk || epochDay.error !== 'invalid-date') {
    const cause = epochDay.isOk ? dayReasons(epochDay.value, constraints)[0] : 'outside-calendar-range';
    const { max, min } = boundsFor(calendar, constraints);
    // Constraint: min이 max보다 늦거나 역법 범위와 겹치지 않으면 고를 수 있는 날이 없어 끝을 말할 수 없음
    if (!cause || cause === 'disabled-date' || min > max) return null;
    return { cause, first: fieldsOf(calendar, min), last: fieldsOf(calendar, max) };
  }
  const nearest = nearestSelectableFields({ calendar, constraints, fields });
  if (calendar.monthsInYear(year).includes(monthCode)) {
    return { cause: 'past-month-end', lastDay: calendar.daysInMonth(year, monthCode), nearest };
  }
  return isLeapMonth ? { cause: 'missing-leap-month', nearest } : null;
};

const nearestSelectableFields = ({
  calendar,
  constraints,
  fields,
}: Omit<InvalidDateInput, 'entry'> & { readonly fields: DateFields }): DateFields | null => {
  const nearest = constrainDateFields(calendar, fields);
  const epochDay = calendar.toEpochDay(nearest);
  // Constraint: 음력 표가 끝나는 해에는 같은 번호의 평달도 없어 앞 달로 옮겨지므로 권하지 않음
  const isSameMonth = nearest.monthCode.startsWith(fields.monthCode.slice(0, REGULAR_MONTH_CODE_LENGTH));
  return isSameMonth && epochDay.isOk && dayReasons(epochDay.value, constraints).length === 0 ? nearest : null;
};
