import {
  calendarIdOf,
  type DateFields,
  type DateString,
  epochDayOf,
  formatDate,
  gregory,
  parseMonthCode,
} from '@lunisolar-picker/calendar';
import { epochDayOfFields, fieldsOf, findCalendar } from '@lunisolar-picker/core';
import { guidanceTextsFor, type LeapMonthTexts, leapMonthTwinOf } from '@lunisolar-picker/core/guidance';
import { type HTMLAttributes, type ReactElement, useContext, useId } from 'react';
import { partAttributes, stateAttributes } from '../contract/data-attributes';
import { PickerDateContext, type PickerDateSource, usePickerDate } from './picker-date';

type LeapMonthOptionView = {
  readonly isLeapMonth: boolean;
  readonly label: string;
  readonly value: DateString;
};

type LeapMonthQuestionView = {
  readonly options: readonly LeapMonthOptionView[];
  readonly question: string;
};

type LeapMonthTextOverrides = { readonly [Name in keyof LeapMonthTexts]?: LeapMonthTexts[Name] | undefined };

export interface LeapMonthChoiceProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  // Goal: 앱이 문구를 바꿈. 주지 않은 문구는 로케일의 것을 씀
  readonly texts?: LeapMonthTextOverrides | undefined;
}

// Goal: 평달과 윤달이 다 있는 달의 날이면 어느 쪽인지 물어, 한 달 가까이 어긋난 날이 말없이 저장되지 않게 함. 무시하면 지금 값 그대로임
// Constraint: 물을 것이 없어도 자리를 둠. 글이 바뀐 것만 읽는 낭독기가 첫 물음도 읽고, theme이 시트의 확인 버튼 자리를 지킴
// Constraint: 물음 줄만 알림. 같은 달에서 날만 바뀌면 물음은 그대로라 다시 읽지 않음
export const LeapMonthChoice = ({ texts, ...domProps }: LeapMonthChoiceProps): ReactElement => {
  const { setValue } = usePickerDate();
  const source = useContext(PickerDateContext);
  const questionId = useId();
  const view = source && questionViewOf(source, texts);
  // Constraint: Biome의 role 규칙은 JSX에 직접 쓴 role만 보므로 속성 객체로 펼침 (preflight 2.7)
  const groupProps = { role: 'group', 'aria-labelledby': questionId };
  return (
    <div {...domProps} {...partAttributes('leap-month-choice')}>
      <div id={questionId} aria-live="polite">
        {view?.question}
      </div>
      {view ? (
        <div {...groupProps}>
          {view.options.map(({ isLeapMonth, label, value }) => (
            <button
              key={String(isLeapMonth)}
              type="button"
              aria-pressed={value === source.value}
              {...stateAttributes({ selected: value === source.value })}
              onClick={() => setValue(value)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

// Constraint: 두 날을 모두 고를 수 있을 때만 물음. 한쪽만 되면 고를 것이 없고, 누른 뒤 줄이 사라져 포커스를 잃는 일도 없음
const questionViewOf = (
  { isLocked, settings: { calendars, locale }, validityOf, value }: PickerDateSource,
  texts: LeapMonthTextOverrides | undefined,
): LeapMonthQuestionView | null => {
  if (value === null || isLocked) return null;
  const calendar = findCalendar(calendars, calendarIdOf(value));
  const fields = fieldsOf(calendar, epochDayOf(value));
  const twin = leapMonthTwinOf(calendar, fields);
  if (!twin) return null;
  const defaultTexts = guidanceTextsFor(locale.id).leapMonth;
  // Constraint: 펼쳐 합치면 앱이 조건에 따라 넘긴 undefined가 기본 문구를 덮어 렌더가 던짐
  const formatOption = texts?.formatOption ?? defaultTexts.formatOption;
  const formatQuestion = texts?.formatQuestion ?? defaultTexts.formatQuestion;

  const optionOf = (optionFields: DateFields): LeapMonthOptionView | null => {
    const epochDay = epochDayOfFields(calendar, optionFields);
    const formatted = formatDate(epochDay, calendar);
    if (!formatted.isOk || !validityOf(formatted.value).isValid) return null;
    const { isLeapMonth, month } = parseMonthCode(optionFields.monthCode);
    const solar = fieldsOf(gregory, epochDay);
    const label = formatOption({
      day: optionFields.day,
      isLeapMonth,
      month,
      solarDay: solar.day,
      solarMonthName: locale.months.short[parseMonthCode(solar.monthCode).month - 1] ?? '',
      solarYear: solar.year,
    });
    return { isLeapMonth, label, value: formatted.value };
  };

  // Constraint: 누른 뒤에도 버튼 자리가 바뀌지 않게 지금 값과 상관없이 평달을 앞에 둠
  const orderedFields = parseMonthCode(fields.monthCode).isLeapMonth ? [twin, fields] : [fields, twin];
  const options = orderedFields.map(optionOf).filter((option) => option !== null);
  if (options.length < orderedFields.length) return null;
  const { month } = parseMonthCode(fields.monthCode);
  return { options, question: formatQuestion({ month, year: fields.year }) };
};
