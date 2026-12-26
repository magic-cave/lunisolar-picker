import {
  type CalendarSystem,
  calendarIdOf,
  type DateFields,
  type DateString,
  epochDayOf,
  gregory,
  parseMonthCode,
  toMonthCode,
  type ValidationReason,
} from '@lunisolar-picker/calendar';
import { epochDayOfFields, fieldsOf, findCalendar, hasLeapMonths, type LocaleData } from '@lunisolar-picker/core';
import {
  type DateEntry,
  type DateGuidanceTexts,
  explainInvalidDate,
  guidanceTextsFor,
  type InvalidDateExplanation,
} from '@lunisolar-picker/core/guidance';
import { type HTMLAttributes, type ReactElement, useContext, useState } from 'react';
import { partAttributes } from '../contract/data-attributes';
import type { DateFieldApi, WheelDateApi } from '../index';
import { PickerDateContext, type PickerDateSource, usePickerDate } from './picker-date';

const INCOMPLETE_REASON: ValidationReason = 'incomplete';

type DateGuidanceTextOverrides = {
  readonly [Name in keyof DateGuidanceTexts]?: DateGuidanceTexts[Name] | undefined;
};

type ExplainedDate = {
  readonly calendar: CalendarSystem;
  readonly entry: DateEntry;
  readonly explanation: InvalidDateExplanation;
};

type GuidanceMessageInput = ExplainedDate & {
  readonly isMoved: boolean;
  readonly locale: LocaleData;
  readonly texts: DateGuidanceTexts;
};

type GuidanceView = {
  // Goal: 누르면 들어갈 가까운 날. 권할 날이 없거나 고칠 칸이 없으면 null
  readonly fix: { readonly apply: () => void; readonly label: string } | null;
  readonly isInvalid: boolean;
  readonly message: string;
};

export interface DateGuidanceProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  // Goal: 앱이 문구를 바꿈. 주지 않은 문구는 로케일의 것을 씀. 막힌 날처럼 이유뿐인 문구는 로케일의 labels.validation
  readonly texts?: DateGuidanceTextOverrides | undefined;
}

// Goal: 친 날이 왜 안 되는지와 가까운 날을 그 자리에서 알림. 고치는 것은 누를 때뿐임 (스펙 5.4). 휠에서는 없는 윤달·30일이라 옮긴 사실을 알림
// Constraint: 말할 것이 없어도 자리를 둠. 글이 바뀐 것만 읽는 낭독기가 첫 문구도 읽음
export const DateGuidance = ({ texts, ...domProps }: DateGuidanceProps): ReactElement => {
  const { validity } = usePickerDate();
  const source = useContext(PickerDateContext);
  const [reason] = validity.reasons;
  const view = source && guidanceViewOf(source, reason, texts);
  const isRevealed = useRevealAfterEntry(view ? source.field : undefined);
  const shown = isRevealed ? view : null;
  return (
    <div {...domProps} {...partAttributes('date-guidance', { invalid: shown?.isInvalid === true })}>
      <div aria-live="polite">{shown?.message}</div>
      {shown?.fix ? (
        <button type="button" onClick={shown.fix.apply}>
          {shown.fix.label}
        </button>
      ) : null}
    </div>
  );
};

// Goal: 치는 동안에는 새 말을 꺼내지 않음. 칸을 벗어나면 보이고, 고치러 돌아와도 숫자를 바꾸기 전까지는 남아 읽을 수 있음
// Constraint: 칸이 없으면(휠·앱 트리거) 치는 중이 없으므로 늘 보임
const useRevealAfterEntry = (field: DateFieldApi | undefined): boolean => {
  const [revealedEntry, setRevealedEntry] = useState<string | null>(null);
  const entry = field ? entryKeyOf(field) : null;
  const isTyping = field?.segmentedField.isFocusWithin === true;
  const nextRevealed = isTyping && entry !== revealedEntry ? null : entry;
  if (nextRevealed !== revealedEntry) setRevealedEntry(nextRevealed);
  return nextRevealed === entry;
};

const entryKeyOf = ({ state }: DateFieldApi): string =>
  [state.entryCalendarId, state.isLeapMonth, ...state.segments.map(({ value }) => value)].join('|');

const guidanceViewOf = (
  source: PickerDateSource,
  reason: ValidationReason | undefined,
  overrides: DateGuidanceTextOverrides | undefined,
): GuidanceView | null => {
  const { field, isLocked, settings, value, wheel } = source;
  const { locale } = settings;
  const texts = mergeTexts(guidanceTextsFor(locale.id).dateGuidance, overrides);
  if (reason === undefined) {
    const moved = wheel && movedDateOf(wheel);
    return moved
      ? { fix: null, isInvalid: false, message: messageOf({ ...moved, isMoved: true, locale, texts }) }
      : null;
  }
  if (reason === INCOMPLETE_REASON) return null;
  const explained = field ? explainField(field) : wheel ? explainWheel(wheel, value) : null;
  if (!explained) return { fix: null, isInvalid: true, message: locale.labels.validation[reason] };
  const nearest = nearestOf(explained.explanation);
  return {
    fix:
      field && nearest && !isLocked
        ? {
            apply: () => replaceEntry(field, nearest),
            label: texts.formatChange(changeOf(explained.entry, nearest)),
          }
        : null,
    isInvalid: true,
    message: messageOf({ ...explained, isMoved: false, locale, texts }),
  };
};

// Constraint: 펼쳐 합치면 앱이 조건에 따라 넘긴 undefined가 기본 문구를 덮어 렌더가 던짐
const mergeTexts = (
  defaults: DateGuidanceTexts,
  overrides: DateGuidanceTextOverrides | undefined,
): DateGuidanceTexts => ({
  formatChange: overrides?.formatChange ?? defaults.formatChange,
  formatMissingLeapMonth: overrides?.formatMissingLeapMonth ?? defaults.formatMissingLeapMonth,
  formatPastMonthEnd: overrides?.formatPastMonthEnd ?? defaults.formatPastMonthEnd,
  formatSelectableRange: overrides?.formatSelectableRange ?? defaults.formatSelectableRange,
});

// Goal: 휠이 없는 윤달·30일 때문에 옮긴 동안만 그 까닭을 돌려줌
// Constraint: min·max 끝으로 잘린 날은 가까운 날과 달라 말하지 않음. 까닭이 윤달·30일이 아님
const movedDateOf = ({ context, entryCalendarId, fields, intendedFields }: WheelDateApi): ExplainedDate | null => {
  const calendar = findCalendar(context.calendars, entryCalendarId);
  const entry = entryOf(intendedFields);
  const explanation = explainInvalidDate({ calendar, constraints: context.constraints, entry });
  const nearest = explanation && nearestOf(explanation);
  const isShown = nearest?.year === fields.year && nearest.monthCode === fields.monthCode && nearest.day === fields.day;
  return explanation && isShown ? { calendar, entry, explanation } : null;
};

const explainField = ({ context, entryCalendar, state }: DateFieldApi): ExplainedDate | null => {
  // Constraint: 다른 역법의 글을 붙여넣은 숫자라 칸의 역법으로 읽은 까닭과 가까운 날이 모두 틀림
  if (state.isCalendarUnreadable || (state.isLeapMonth && !hasLeapMonths(entryCalendar))) return null;
  const numberOf = (kind: 'day' | 'month' | 'year'): number =>
    state.segments.find((segment) => segment.kind === kind)?.value ?? 0;
  const entry: DateEntry = {
    day: numberOf('day'),
    isLeapMonth: state.isLeapMonth,
    month: numberOf('month'),
    year: numberOf('year'),
  };
  const explanation = explainInvalidDate({ calendar: entryCalendar, constraints: context.constraints, entry });
  return explanation && { calendar: entryCalendar, entry, explanation };
};

// Constraint: 부모가 준 값이 min·max 밖이면 휠은 잘린 날을 보이므로 보이는 날이 아니라 원래 값으로 설명함
const explainWheel = ({ context, value }: WheelDateApi, shownValue: DateString | null): ExplainedDate | null => {
  const explainedValue = value ?? shownValue;
  if (explainedValue === null) return null;
  const calendar = findCalendar(context.calendars, calendarIdOf(explainedValue));
  const entry = entryOf(fieldsOf(calendar, epochDayOf(explainedValue)));
  const explanation = explainInvalidDate({ calendar, constraints: context.constraints, entry });
  return explanation && { calendar, entry, explanation };
};

const entryOf = ({ day, monthCode, year }: DateFields): DateEntry => ({ day, year, ...parseMonthCode(monthCode) });

const nearestOf = (explanation: InvalidDateExplanation): DateFields | null =>
  'nearest' in explanation ? explanation.nearest : null;

const changeOf = (entry: DateEntry, nearest: DateFields): Parameters<DateGuidanceTexts['formatChange']>[0] => ({
  day: nearest.day === entry.day ? null : nearest.day,
  month: parseMonthCode(nearest.monthCode).isLeapMonth === entry.isLeapMonth ? null : entry.month,
});

const messageOf = ({ calendar, entry, explanation, isMoved, locale, texts }: GuidanceMessageInput): string => {
  const { isLeapMonth, month, year } = entry;
  switch (explanation.cause) {
    case 'missing-leap-month': {
      const day = explanation.nearest ? changeOf(entry, explanation.nearest).day : null;
      return texts.formatMissingLeapMonth({ day, isMoved, month, year });
    }
    case 'past-month-end': {
      const monthLabel = locale.formatHeading({ monthCode: toMonthCode(month, isLeapMonth), year }, calendar.id);
      return texts.formatPastMonthEnd({ isMoved, lastDay: explanation.lastDay, monthLabel });
    }
    default:
      return texts.formatSelectableRange({
        firstLabel: explanation.cause === 'after-max' ? null : dateLabelOf(explanation.first, calendar, locale),
        lastLabel: explanation.cause === 'before-min' ? null : dateLabelOf(explanation.last, calendar, locale),
      });
  }
};

// Goal: 음력 칸의 끝 날짜를 양력으로 읽지 않게 역법 이름을 붙임
const dateLabelOf = (fields: DateFields, { id }: CalendarSystem, locale: LocaleData): string => {
  const label = locale.formatDateLabel(fields, id);
  const calendarName = locale.calendarNames[id];
  return id === gregory.id || label.includes(calendarName) ? label : `${calendarName} ${label}`;
};

// Goal: 사용자가 친 것처럼 칸을 바꿔 onValueChange가 한 번 옴
// Constraint: picker를 거치면 부모가 null을 받아들이지 않고 전 값을 쥔 앱에서 전 값과 같은 날이 바뀐 것 없음으로 버려져 버튼이 듣지 않음
// Constraint: 포커스를 먼저 옮김. 값이 맞아지며 사라지는 버튼과 함께 포커스가 body로 떨어지지 않게 함
const replaceEntry = (field: DateFieldApi, fields: DateFields): void => {
  const { entryCalendar } = field;
  field.focus();
  field.send({
    type: 'value.sync',
    selected: { calendarId: entryCalendar.id, epochDay: epochDayOfFields(entryCalendar, fields) },
    entryCalendarId: entryCalendar.id,
  });
};
