import {
  type CalendarId,
  type CalendarSystem,
  calendarIdOf,
  type DateString,
  epochDayOf,
  formatDate,
} from '@lunisolar-picker/calendar';
import {
  boundsFor,
  clampEpochDay,
  type DateConstraints,
  epochDayOfFields,
  fieldsOf,
  findCalendar,
  invalidBecause,
  type LocaleLabels,
  nearestEpochDay,
  resolveConstraints,
  VALID,
  type Validity,
} from '@lunisolar-picker/core';
import { type ReactElement, type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PART_ATTRIBUTE, partAttributes } from '../contract/data-attributes';
import {
  HiddenInput,
  type UseWheelDateProps,
  useControllableState,
  usePickerSettings,
  useWheelDate,
  type ValueChangeDetails,
  Wheel,
  type WheelDateApi,
} from '../index';
import type { PickerOpenProps } from './date-picker';
import { dateValidityOf, moveDateOffRemovedCalendar, parseDateValue, useValueOnProvidedCalendars } from './date-value';
import { CalendarIcon, ValueTrigger } from './default-trigger';
import { formatDisplayDate } from './format-display-value';
import { PickerClearButton } from './picker-clear-button';
import { PickerFooter } from './picker-footer';
import { PickerHint, useHintLink } from './picker-hint';
import { PickerSurface } from './picker-surface';
import type { PickerTriggerProps, TriggerRenderProps } from './trigger-render-props';
import { useAppTriggerProps } from './use-app-trigger-props';
import { useFieldRemount } from './use-field-remount';
import { useInvalidValueReport } from './use-invalid-value-report';

const WHEEL_SELECTOR = `[${PART_ATTRIBUTE}="wheel"]`;

type ClosedSheetCalendarRequestInput = {
  readonly entryCalendar: CalendarId | undefined;
  readonly isOpen: boolean;
  readonly isSheet: boolean;
  readonly onRequest: (calendarId: CalendarId) => void;
  readonly value: string | null;
};

type ConfirmedDraft = {
  // Goal: 시트 안에서 사용자가 버튼으로 고른 역법. 버튼을 쓰지 않았으면 undefined
  readonly chosenCalendarId: CalendarId | undefined;
  readonly shownValue: DateString;
};

type DraftStartInput = {
  readonly calendars: readonly CalendarSystem[];
  readonly constraints: DateConstraints;
  readonly value: DateString | null;
};

type HintSlot = {
  readonly content: ReactNode;
  readonly describedBy: string | undefined;
  readonly id: string;
  readonly onInvalidValue: UseWheelDateProps['onInvalidValue'];
  readonly validityOf: (value: DateString | null) => Validity;
};

type InlineWheelProps = {
  readonly hint: HintSlot;
  readonly isToggleShown: boolean;
  readonly labelProps: WheelLabelProps;
  readonly ref: Ref<{ focus(): void }>;
  readonly wheelProps: UseWheelDateProps;
};

type SheetWheelDraftProps = {
  readonly hint: HintSlot;
  readonly initialValue: DateString | null;
  readonly isToggleShown: boolean;
  readonly label: string;
  readonly labels: Pick<LocaleLabels, 'cancel' | 'confirm'>;
  readonly onCancel: () => void;
  readonly onConfirm: (confirmed: ConfirmedDraft) => void;
  readonly wheelProps: UseWheelDateProps;
};

type WheelHintProps = {
  readonly hint: HintSlot;
  readonly validity: Validity;
  readonly value: DateString | null;
  readonly wheel: WheelDateApi;
};

type WheelColumnsProps = {
  readonly hasAutofocus?: boolean | undefined;
  readonly labelProps: WheelLabelProps;
  readonly wheel: WheelDateApi;
};

type WheelPanelProps = WheelColumnsProps & {
  readonly isToggleShown: boolean;
};

export interface WheelDatePickerProps extends UseWheelDateProps, PickerOpenProps {
  readonly 'aria-describedby'?: string | undefined;
  readonly 'aria-label'?: string | undefined;
  readonly 'aria-labelledby'?: string | undefined;
  readonly className?: string | undefined;
  // Goal: 휠 아래 한 줄. 시트에서는 확인 버튼 위에 확인 전 초안으로 그림. 안에서 usePickerDate로 지금 보이는 날을 읽고 바꿈
  readonly hint?: ReactNode;
  readonly id?: string | undefined;
  // Goal: 값이 있고 비활성·읽기 전용이 아니면 휠(시트면 트리거) 옆에 지우기 버튼을 보임. false면 그리지 않음 (스펙 2 clearable)
  readonly isClearable?: boolean | undefined;
  readonly placeholder?: string | undefined;
  // Goal: 생년월일처럼 휠을 화면에 바로 두거나(inline), 모바일에서 시트로 열어 확인을 눌러 반영함(sheet)
  readonly presentation?: 'inline' | 'sheet' | undefined;
  // Goal: ref.focus()가 휠의 첫 열(시트면 트리거)에 포커스함. react-hook-form이 검증 실패 칸으로 포커스를 옮길 때 씀 (스펙 7.6, preflight 3.7)
  readonly ref?: Ref<{ focus(): void }> | undefined;
  readonly renderTrigger?: ((props: TriggerRenderProps) => ReactElement) | undefined;
  readonly separator?: string | undefined;
  // Goal: 역법이 둘 이상이면 휠 위에 양력·음력 버튼을 보임. 정하지 않으면 앱이 entryCalendar를 넘길 때만 앱의 버튼이 있다고 보고 그리지 않음
  readonly showsCalendarToggle?: boolean | undefined;
}

type WheelLabelProps = {
  readonly 'aria-describedby': string | undefined;
  readonly 'aria-label': string;
  readonly 'aria-labelledby': string | undefined;
  readonly id: string | undefined;
};

export const WheelDatePicker = (props: WheelDatePickerProps): ReactElement => {
  // Constraint: 폼 참여(name·form·required)는 picker의 숨은 입력 하나가 맡고 Wheel.HiddenInput은 그리지 않음. 시트의 휠은 닫히면 언마운트되어 그 입력도 사라지고, picker가 휠을 제어하므로 휠 쪽 reset은 무시되기 때문 (계약 §3.5)
  // Constraint: onBlur·onInvalidValue·ref·라벨은 inline이면 휠이, 시트면 트리거가 맡음. 시트가 열릴 때마다 같은 오류를 또 알리지 않게 함
  const {
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    defaultOpen,
    defaultValue,
    form,
    hint,
    id,
    isClearable = true,
    name,
    onBlur,
    onInvalidValue,
    onOpenChange,
    onValueChange,
    open,
    placeholder,
    presentation = 'inline',
    ref,
    renderTrigger,
    required,
    separator,
    showsCalendarToggle = props.entryCalendar === undefined,
    value,
    ...wheelProps
  } = props;
  const settings = usePickerSettings(props);
  // Constraint: 기본값은 M3 입력 부품처럼 조용히 해석함. 해석할 수 없는 기본값은 빈 값으로 시작하고 onInvalidValue는 제어 값에만 불림
  const [currentValue, setCurrentValue] = useControllableState<string | null>(
    value,
    parseDateValue(defaultValue ?? null, settings.calendars).value,
    undefined,
  );
  useValueOnProvidedCalendars({
    isControlled: value !== undefined,
    moveValue: (current, previousCalendars) =>
      moveDateOffRemovedCalendar({ calendars: settings.calendars, previousCalendars, value: current }),
    settings,
    setValue: setCurrentValue,
    value: currentValue,
  });
  const [isOpen, setOpen] = useControllableState<boolean>(open, defaultOpen ?? false, onOpenChange);
  const [mountedDefault] = useState(() => defaultValue ?? null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { fieldKey, fieldRef, remountField } = useFieldRemount({ fieldSelector: WHEEL_SELECTOR, rootRef });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const isSheet = presentation === 'sheet';
  const { describedBy, hintId } = useHintLink(hint, isSheet ? undefined : ariaDescribedBy);
  const hintSlot: HintSlot = {
    content: hint,
    describedBy,
    id: hintId,
    onInvalidValue,
    validityOf: (date) => dateValidityOf({ calendars: settings.calendars, constraints: props, value: date }),
  };
  const { labels } = settings.locale;
  const parsed = parseDateValue(currentValue, settings.calendars);
  const parsedValue = parsed.value;
  const labelProps = {
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  };
  const toAppTriggerProps = useAppTriggerProps({ isOpen, labelProps, onBlur });

  const focusInput = (): void => {
    if (isSheet) triggerRef.current?.focus();
    else fieldRef.current?.focus();
  };
  useImperativeHandle(ref, () => ({ focus: focusInput }));
  useInvalidValueReport({
    calendarKey: settings.calendarKey,
    input: currentValue || null,
    isEnabled: isSheet,
    onInvalidValue,
    reason: parsed.invalidReason,
  });

  const changeValue = (next: DateString | null, details: ValueChangeDetails): void => {
    setCurrentValue(next);
    onValueChange?.(next, details);
  };

  // Goal: 확인은 시트에 보이는 날을 확정함. 굴리지 않았어도 보이는 날(값이 없으면 initialDate나 오늘, 제약 밖 값이면 잘린 날)이 지금 값과 다르면 알림 (계약 §3.3 #8, preflight 2.16)
  // Constraint: 시트에서 고른 역법은 확인해야 앱에 알림. 미리 알리면 취소한 뒤에도 앱의 entryCalendar가 바뀐 채 남음
  const confirmDraft = ({ chosenCalendarId, shownValue }: ConfirmedDraft): void => {
    if (chosenCalendarId === calendarIdOf(shownValue)) wheelProps.onEntryCalendarChange?.(chosenCalendarId);
    if (shownValue !== parsedValue) {
      changeValue(shownValue, {
        validity: dateValidityOf({ calendars: settings.calendars, constraints: props, value: shownValue }),
      });
    }
    setOpen(false);
  };

  // Goal: 인라인 휠처럼 같은 날(keep-numbers면 같은 숫자)을 앱이 요청한 역법으로 다시 적어 알림. 그 역법이 적을 수 없는 날이면 값을 비우고 이유를 알림 (계약 §3.3)
  const restateValue = (calendarId: CalendarId): void => {
    const calendar = settings.calendars.find((candidate) => candidate.id === calendarId);
    if (parsedValue === null || calendar === undefined || calendarIdOf(parsedValue) === calendarId) return;
    const epochDay = epochDayOf(parsedValue);
    const restated = formatDate(
      wheelProps.calendarSwitch === 'keep-numbers'
        ? nearestEpochDay(
            calendar,
            fieldsOf(findCalendar(settings.calendars, calendarIdOf(parsedValue)), epochDay),
            boundsFor(calendar, resolveConstraints(props, calendar, settings.calendars)),
          )
        : epochDay,
      calendar,
    );
    // Constraint: 앱이 같은 갱신에서 시트까지 열었으면 초안이 이미 옛 표기로 시작했으므로 새 표기로 다시 시작함
    remountField();
    if (restated.isOk) {
      changeValue(restated.value, {
        validity: dateValidityOf({ calendars: settings.calendars, constraints: props, value: restated.value }),
      });
    } else changeValue(null, { validity: invalidBecause(['outside-calendar-range']) });
  };
  useClosedSheetCalendarRequest({
    entryCalendar: wheelProps.entryCalendar,
    isOpen,
    isSheet,
    onRequest: restateValue,
    value: currentValue,
  });

  // Goal: M3 입력 부품과 같은 reset 규칙. 비제어만 마운트 때 기본값(그 역법이 빠졌으면 빈 값)으로 돌아가며 알리고, 제어 값은 부모가 정함 (계약 §3.3 #1)
  // Constraint: 휠은 값이 비어도 보이던 날에 머물므로 다시 마운트해 빈 기본값이면 initialDate나 오늘을 보이게 함
  const resetToDefault = (): void => {
    if (value !== undefined) return;
    const restored = parseDateValue(mountedDefault, settings.calendars).value;
    // Constraint: 시트에는 다시 마운트할 입력 자리가 없음. 시트의 휠은 열 때마다 새로 마운트됨
    if (!isSheet) remountField();
    if (restored === parsedValue) return;
    setCurrentValue(restored);
    onValueChange?.(restored, {
      validity: dateValidityOf({ calendars: settings.calendars, constraints: props, value: restored }),
    });
  };

  // Constraint: 빈 값은 VALID로 알림. 포커스를 먼저 옮겨, 값이 비며 사라지는 지우기 버튼과 함께 포커스가 body로 떨어지지 않게 함
  // Constraint: 휠은 값이 비어도 보이던 날에 머물므로 form reset처럼 다시 마운트해 initialDate나 오늘을 보이고, 새 휠의 첫 열로 포커스함
  const clearValue = (): void => {
    if (isSheet) focusInput();
    else remountField({ shouldFocusField: true });
    changeValue(null, { validity: VALID });
  };

  const renderPickerTrigger = (triggerProps: PickerTriggerProps): ReactElement => {
    const appTriggerProps = toAppTriggerProps(triggerProps);
    const displayValue = formatDisplayDate(currentValue, settings, separator);
    return renderTrigger ? (
      renderTrigger({ displayValue, isOpen, placeholder: placeholder ?? '', triggerProps: appTriggerProps })
    ) : (
      <ValueTrigger
        triggerProps={appTriggerProps}
        label={ariaLabel ?? labels.chooseDate}
        icon={<CalendarIcon />}
        placeholder={placeholder}
        text={displayValue}
      />
    );
  };

  const isVisiblyInvalid =
    wheelProps.invalid === true ||
    !dateValidityOf({ calendars: settings.calendars, constraints: props, value: parsedValue }).isValid;
  const isClearShown =
    isClearable && parsedValue !== null && wheelProps.disabled !== true && wheelProps.readOnly !== true;
  return (
    <div
      ref={rootRef}
      className={className}
      {...partAttributes('wheel-date-picker', {
        open: isSheet && isOpen,
        invalid: isVisiblyInvalid,
        placeholder: isSheet && parsedValue === null,
        hint: !isSheet && Boolean(hint),
      })}
    >
      {isSheet ? (
        <PickerSurface
          presentation="sheet"
          isOpen={isOpen}
          isDisabled={wheelProps.disabled === true}
          isReadOnly={wheelProps.readOnly === true}
          onOpenChange={setOpen}
          label={ariaLabel ?? labels.chooseDate}
          renderTrigger={renderPickerTrigger}
          triggerRef={triggerRef}
        >
          <SheetWheelDraft
            key={fieldKey}
            hint={hintSlot}
            initialValue={parsedValue}
            label={labels.chooseDate}
            labels={labels}
            isToggleShown={showsCalendarToggle}
            wheelProps={wheelProps}
            onCancel={() => setOpen(false)}
            onConfirm={confirmDraft}
          />
        </PickerSurface>
      ) : (
        <InlineWheel
          key={fieldKey}
          ref={fieldRef}
          hint={hintSlot}
          isToggleShown={showsCalendarToggle}
          labelProps={{
            ...labelProps,
            'aria-describedby': describedBy,
            'aria-label': ariaLabel ?? labels.chooseDate,
          }}
          wheelProps={{ ...wheelProps, onBlur, onInvalidValue, value: currentValue, onValueChange: changeValue }}
        />
      )}
      {isClearShown ? <PickerClearButton label={labels.clear} onClear={clearValue} /> : null}
      <HiddenInput
        name={name}
        form={form}
        required={required}
        disabled={wheelProps.disabled}
        value={parsedValue ?? ''}
        onFocusRequest={focusInput}
        onFormReset={resetToDefault}
      />
    </div>
  );
};

// Goal: 휠이 마운트되지 않은 닫힌 시트에서도 entryCalendar가 실제로 바뀌면 명시적 요청으로 봄. 인라인 휠과 열린 시트의 초안은 useWheelDate가 스스로 처리함
// Constraint: 앱이 같은 갱신에서 값도 바꾸면 인라인처럼 값의 역법이 이김
const useClosedSheetCalendarRequest = ({
  entryCalendar,
  isOpen,
  isSheet,
  onRequest,
  value,
}: ClosedSheetCalendarRequestInput): void => {
  const committedRef = useRef({ entryCalendar, isOpen, value });
  useEffect(() => {
    const previous = committedRef.current;
    // 의도적 변경: React ref 객체는 current 대입으로만 갱신됨
    committedRef.current = { entryCalendar: entryCalendar ?? previous.entryCalendar, isOpen, value };
    if (entryCalendar === undefined || entryCalendar === previous.entryCalendar) return;
    // Constraint: 앱이 같은 갱신에서 시트를 닫으면 초안은 전환을 보지 못한 채 언마운트되므로, 전환 앞뒤로 열려 있을 때만 초안에 맡김
    const isSeenByDraft = previous.isOpen && isOpen;
    if (isSheet && !isSeenByDraft && value === previous.value) onRequest(entryCalendar);
  });
};

const InlineWheel = ({ hint, isToggleShown, labelProps, ref, wheelProps }: InlineWheelProps): ReactElement => {
  const wheel = useWheelDate(wheelProps);
  useImperativeHandle(ref, () => ({ focus: wheel.focus }), [wheel.focus]);
  // Constraint: 고른 값이 제약 밖이면 휠은 잘린 날을 보이므로 hint도 보이는 날을 따름
  const shownValue = wheel.value === null ? null : shownValueOf(wheel, wheel.context.calendars);
  return (
    <>
      <WheelPanel wheel={wheel} labelProps={labelProps} isToggleShown={isToggleShown} />
      <WheelHint hint={hint} validity={wheel.validity} value={shownValue} wheel={wheel} />
    </>
  );
};

// Goal: 시트 안 휠은 굴리는 동안 값을 바꾸지 않고 확인을 눌러야 반영함. 시트가 닫히면 언마운트되어 임시 값도 버려짐
const SheetWheelDraft = ({
  hint,
  initialValue,
  isToggleShown,
  label,
  labels,
  onCancel,
  onConfirm,
  wheelProps,
}: SheetWheelDraftProps): ReactElement => {
  const settings = usePickerSettings(wheelProps);
  const [chosenCalendarId, setChosenCalendarId] = useState<CalendarId | undefined>();
  // Constraint: 휠은 제약 밖 값을 잘라 보여도 원래 값으로 무효를 알리므로, 확인이 확정할 잘린 날에서 시작해 보이는 날과 무효 표시를 맞춤
  const wheel = useWheelDate({
    ...wheelProps,
    onEntryCalendarChange: setChosenCalendarId,
    defaultValue: draftStartOf({ calendars: settings.calendars, constraints: wheelProps, value: initialValue }),
  });
  const shownValue = shownValueOf(wheel, settings.calendars);
  const shownValidity =
    shownValue === null
      ? invalidBecause(['outside-calendar-range'])
      : dateValidityOf({ calendars: settings.calendars, constraints: wheelProps, value: shownValue });
  return (
    <>
      {/* Goal: 버튼이 앞에 생겨도 시트는 전처럼 연도 열에서 시작함. 인라인 휠은 앱의 팝오버에 놓일 수 있어 첫 포커스를 가져가지 않음 */}
      <WheelPanel
        wheel={wheel}
        hasAutofocus
        isToggleShown={isToggleShown}
        labelProps={{
          id: undefined,
          'aria-describedby': hint.describedBy,
          'aria-label': label,
          'aria-labelledby': undefined,
        }}
      />
      <WheelHint hint={hint} validity={shownValidity} value={shownValue} wheel={wheel} />
      <PickerFooter
        labels={labels}
        isConfirmDisabled={!shownValidity.isValid}
        onCancel={onCancel}
        onConfirm={() => {
          // Constraint: 보이는 날을 적을 수 없으면 확인이 비활성이라 닿지 않음. 타입을 좁히려는 방어 검사
          if (shownValue !== null) onConfirm({ chosenCalendarId, shownValue });
        }}
      />
    </>
  );
};

const WheelHint = ({ hint, validity, value, wheel }: WheelHintProps): ReactElement | null =>
  hint.content ? (
    <PickerHint
      id={hint.id}
      source={{
        changeValue: wheel.setValue,
        isLocked: wheel.isDisabled || wheel.isReadOnly,
        onInvalidValue: hint.onInvalidValue,
        settings: wheel.context,
        validity,
        validityOf: hint.validityOf,
        value,
        wheel,
      }}
    >
      {hint.content}
    </PickerHint>
  ) : null;

// Goal: 버튼이 있을 때만 휠을 묶어, 역법이 하나이거나 앱이 버튼을 그리는 화면의 DOM은 그대로 둠
const WheelPanel = ({ hasAutofocus, isToggleShown, labelProps, wheel }: WheelPanelProps): ReactElement => {
  if (!isToggleShown || wheel.context.calendars.length < 2) {
    return <WheelColumns wheel={wheel} labelProps={labelProps} />;
  }
  return (
    <div {...partAttributes('wheel-date-panel')}>
      <Wheel.CalendarToggle wheel={wheel} />
      <WheelColumns wheel={wheel} labelProps={labelProps} hasAutofocus={hasAutofocus} />
    </div>
  );
};

const WheelColumns = ({ hasAutofocus, labelProps, wheel }: WheelColumnsProps): ReactElement => (
  <Wheel.Root {...wheel.getWheelRootProps()} {...labelProps}>
    <Wheel.Column
      options={wheel.columns.years}
      value={wheel.fields.year}
      onValueChange={wheel.selectYear}
      hasAutofocus={hasAutofocus}
      label={wheel.labels.year}
    />
    <Wheel.Column
      options={wheel.columns.months}
      value={wheel.fields.monthCode}
      onValueChange={wheel.selectMonth}
      label={wheel.labels.month}
    />
    <Wheel.Column
      options={wheel.columns.days}
      value={wheel.fields.day}
      onValueChange={wheel.selectDay}
      label={wheel.labels.day}
    />
    <Wheel.Highlight />
  </Wheel.Root>
);

// Goal: 확인이 확정할 날. 제약 밖 값은 제약 범위로 자르고, 고를 날이 없거나 자른 날을 적을 수 없으면 원래 값을 둠
const draftStartOf = ({ calendars, constraints, value }: DraftStartInput): DateString | null => {
  if (value === null) return null;
  const calendar = findCalendar(calendars, calendarIdOf(value));
  const bounds = boundsFor(calendar, resolveConstraints(constraints, calendar, calendars));
  if (bounds.min > bounds.max) return value;
  const formatted = formatDate(clampEpochDay(epochDayOf(value), bounds), calendar);
  return formatted.isOk ? formatted.value : value;
};

// Constraint: 휠의 value는 고른 적이 없으면 null이고 제약 밖 부모 값이면 잘리기 전 값이라, 확인은 늘 보이는 칸(fields)으로 날을 정함
const shownValueOf = (wheel: WheelDateApi, calendars: readonly CalendarSystem[]): DateString | null => {
  const calendar = findCalendar(calendars, wheel.entryCalendarId);
  const formatted = formatDate(epochDayOfFields(calendar, wheel.fields), calendar);
  return formatted.isOk ? formatted.value : null;
};
