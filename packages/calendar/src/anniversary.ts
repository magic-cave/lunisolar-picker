import {
  brandEpochDay,
  type CalendarSystem,
  type DateString,
  epochDayOf,
  err,
  formatDate,
  gregory,
  LunisolarPickerError,
  ok,
  type ParseDateOptions,
  type ParsedDate,
  parseDate,
  parseMonthCode,
  type Result,
  toMonthCode,
  type ValidationReason,
} from '@lunisolar-picker/calendar';

const CALENDAR_END = 'outside-calendar-range';

export type AnniversaryMoveReason = 'no-leap-month' | 'no-such-day';

// Goal: moveReasons가 비어 있으면 원래 월·일 그대로임. year는 기념일이 속한 해라서 섣달그믐이 다음 날로 옮겨져 설날이 되어도 앞 해로 남음
export interface Anniversary {
  readonly moveReasons: readonly AnniversaryMoveReason[];
  readonly value: DateString;
  readonly year: number;
}

export interface AnniversaryOptions extends ParseDateOptions {
  readonly from: string;
  readonly leapMonth?: 'regular' | 'skip';
  readonly missingDay?: 'next-day' | 'previous-day' | 'skip';
}

export interface ListAnniversariesOptions extends AnniversaryOptions {
  readonly count: number;
}

// Goal: 역법 자료가 끝나 count만큼 구하지 못한 것을 조용히 넘기지 않고 stoppedBy로 알림 (ADR-0002)
export interface AnniversaryList {
  readonly anniversaries: readonly Anniversary[];
  readonly stoppedBy: 'outside-calendar-range' | null;
}

type FindInYearInput = {
  readonly calendar: CalendarSystem;
  readonly options: AnniversaryOptions;
  readonly origin: ParsedDate;
  readonly year: number;
};

export const nextAnniversary = (value: string, options: AnniversaryOptions): Result<Anniversary, ValidationReason> => {
  const list = listAnniversaries(value, { ...options, count: 1 });
  if (!list.isOk) return list;
  const [anniversary] = list.value.anniversaries;
  return anniversary ? ok(anniversary) : err(CALENDAR_END);
};

export const listAnniversaries = (
  value: string,
  options: ListAnniversariesOptions,
): Result<AnniversaryList, ValidationReason> => {
  const { calendars, count } = options;
  if (!Number.isInteger(count) || count < 1) {
    throw new LunisolarPickerError(`count must be a positive integer, received ${count}`);
  }
  const origin = parseDate(value, options);
  if (!origin.isOk) return origin;
  const from = parseDate(options.from, options);
  if (!from.isOk) return from;

  const calendar = calendars?.find(({ id }) => id === origin.value.calendar) ?? gregory;
  const firstDay = brandEpochDay(Math.max(origin.value.epochDay, from.value.epochDay));
  const firstFields = calendar.fromEpochDay(firstDay);
  if (!firstFields.isOk) return ok({ anniversaries: [], stoppedBy: CALENDAR_END });

  const anniversaries: Anniversary[] = [];
  // Constraint: 앞 해의 마지막 날이 다음 날로 옮겨지면 이 해의 첫날이 되므로 한 해 앞부터 찾음
  let year = Math.max(origin.value.year, firstFields.value.year - 1);
  while (anniversaries.length < count) {
    const found = findInYear({ calendar, options, origin: origin.value, year });
    if (!found.isOk) return ok({ anniversaries, stoppedBy: CALENDAR_END });
    if (found.value && epochDayOf(found.value.value) >= firstDay) anniversaries.push(found.value);
    year += 1;
  }
  return ok({ anniversaries, stoppedBy: null });
};

const findInYear = ({
  calendar,
  options: { leapMonth = 'regular', missingDay = 'previous-day' },
  origin,
  year,
}: FindInYearInput): Result<Anniversary | null, ValidationReason> => {
  const moveReasons: AnniversaryMoveReason[] = [];
  let { monthCode } = origin;
  let monthStart = calendar.toEpochDay({ year, monthCode, day: 1 });
  // Constraint: 자료가 끝난 해의 뒤쪽 달은 '없는 달'이 아니라 '범위 밖'이므로 invalid-date일 때만 윤달이 없는 해로 봄
  if (!monthStart.isOk && monthStart.error === 'invalid-date') {
    if (leapMonth === 'skip') return ok(null);
    monthCode = toMonthCode(parseMonthCode(monthCode).month, false);
    monthStart = calendar.toEpochDay({ year, monthCode, day: 1 });
    moveReasons.push('no-leap-month');
  }
  if (!monthStart.isOk) return monthStart;

  const lastDay = calendar.daysInMonth(year, monthCode);
  let { day } = origin;
  if (day > lastDay) {
    if (missingDay === 'skip') return ok(null);
    day = missingDay === 'next-day' ? lastDay + 1 : lastDay;
    moveReasons.push('no-such-day');
  }
  const value = formatDate(brandEpochDay(monthStart.value + day - 1), calendar);
  return value.isOk ? ok({ moveReasons, value: value.value, year }) : value;
};
