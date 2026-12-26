import { type DateString, LunisolarPickerError } from '@lunisolar-picker/calendar';
import type { Validity } from '@lunisolar-picker/core';
import { type Context, createContext, useContext } from 'react';
import type { DateFieldApi, PickerSettings, SharedPickerProps, WheelDateApi } from '../index';
import { parseDateValue } from './date-value';

export const PickerDateContext: Context<PickerDateSource | null> = createContext<PickerDateSource | null>(null);

// Goal: DatePicker·WheelDatePicker의 hint 자리가 지금 보이는 날을 읽고 바꾸는 통로
export interface PickerDate {
  // Goal: value가 null인 이유(incomplete·invalid-date 등)와 제약을 어긴 이유. 이유를 앱이 직접 그릴 때 씀
  readonly validity: Validity;
  // Goal: 입력 칸·휠에 지금 보이는 날. 비었거나 입력 중이면 null이고, 시트 휠에서는 아직 확인하지 않은 초안
  readonly value: DateString | null;
  // Goal: 칸·휠을 이 날로 바꿈. 시트 휠에서는 초안만 바뀌고 확인해야 앱에 알리며, 늘 보이는 날이 있어 null은 아무것도 바꾸지 않음
  setValue(value: string | null): void;
}

// Constraint: 해석·잠금 판단은 usePickerDate에 두고 picker는 재료만 넘김. hint를 쓰지 않는 앱의 번들에 그 코드가 들어가지 않음
export type PickerDateSource = Pick<PickerDate, 'value'> & {
  readonly changeValue: (value: DateString | null) => void;
  // Goal: 입력 칸 안의 안내면 그 칸. 까닭(incomplete 등)과 친 숫자는 칸만 앎
  readonly field?: DateFieldApi | undefined;
  readonly isLocked: boolean;
  readonly onInvalidValue: SharedPickerProps['onInvalidValue'];
  readonly settings: Pick<PickerSettings, 'calendars' | 'locale'>;
  // Goal: 휠이 아는 까닭. 칸도 휠도 없으면(앱 트리거) 보이는 날을 validityOf로 판정함
  readonly validity?: Validity | undefined;
  // Goal: 안내가 권하려는 날을 picker의 min·max·isDateDisabled로 미리 판정함
  readonly validityOf: (value: DateString | null) => Validity;
  readonly wheel?: WheelDateApi | undefined;
};

export const usePickerDate = (): PickerDate => {
  const source = useContext(PickerDateContext);
  if (!source) {
    throw new LunisolarPickerError('usePickerDate must be used inside the hint of DatePicker or WheelDatePicker');
  }
  const { changeValue, field, isLocked, onInvalidValue, settings, validityOf, value } = source;
  const validity = field?.validity ?? source.validity ?? validityOf(value);
  // Constraint: 읽지 못한 날짜는 앱 실수이므로 값을 바꾸지 않고 picker의 onInvalidValue로 알림 (usePickerSelection과 같음)
  const setValue = (next: string | null): void => {
    if (isLocked) return;
    const parsed = parseDateValue(next, settings.calendars);
    if (next !== null && parsed.invalidReason !== null) onInvalidValue?.(next, parsed.invalidReason);
    else changeValue(parsed.value);
  };
  return { setValue, validity, value };
};
