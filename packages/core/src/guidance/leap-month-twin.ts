import { type CalendarSystem, type DateFields, parseMonthCode } from '@lunisolar-picker/calendar';

// Goal: 평달과 윤달이 다 있는 달에서 고른 날이면 다른 쪽 달의 같은 날을 돌려줌. 한쪽 달에만 있는 날이거나 윤달이 없으면 null
// Constraint: 역법 이름으로 나누지 않고 그해의 달 목록으로 판정함. 윤달이 없는 역법은 늘 null
export const leapMonthTwinOf = (calendar: CalendarSystem, fields: DateFields): DateFields | null => {
  // Constraint: 범위 밖 해의 monthsInYear는 던지므로 그 역법에 있는 날인지 먼저 봄
  if (!calendar.toEpochDay(fields).isOk) return null;
  const { month } = parseMonthCode(fields.monthCode);
  const twinCode = calendar
    .monthsInYear(fields.year)
    .find((code) => code !== fields.monthCode && parseMonthCode(code).month === month);
  if (!twinCode) return null;
  const twin: DateFields = { ...fields, monthCode: twinCode };
  return calendar.toEpochDay(twin).isOk ? twin : null;
};
