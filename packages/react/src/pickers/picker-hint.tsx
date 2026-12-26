import { type ReactElement, type ReactNode, useId } from 'react';
import { partAttributes } from '../contract/data-attributes';
import { type DateFieldApi, useDateFieldContext } from '../index';
import { PickerDateContext, type PickerDateSource } from './picker-date';

type FieldHintProps = Omit<PickerHintProps, 'source'> & {
  readonly source: Omit<PickerDateSource, 'field' | 'validity' | 'value' | 'wheel'>;
};

type HintLink = {
  readonly describedBy: string | undefined;
  readonly hintId: string;
};

type PickerHintProps = {
  readonly children: ReactNode;
  readonly id: string;
  readonly source: PickerDateSource;
};

// Goal: 칸·휠의 설명에 앱이 준 aria-describedby를 지우지 않고 hint를 이어 붙임
export const useHintLink = (hint: ReactNode, describedBy: string | undefined): HintLink => {
  const hintId = useId();
  if (!hint) return { describedBy, hintId };
  return { describedBy: describedBy ? `${describedBy} ${hintId}` : hintId, hintId };
};

export const PickerHint = ({ children, id, source }: PickerHintProps): ReactElement => (
  <PickerDateContext value={source}>
    <div id={id} {...partAttributes('picker-hint')}>
      {children}
    </div>
  </PickerDateContext>
);

// Constraint: 입력 중인 까닭(incomplete·invalid-date)은 입력 칸만 알고 onValueChange로는 오지 않으므로 DateField.Root 안에서 칸의 상태를 읽음
export const FieldHint = ({ source, ...props }: FieldHintProps): ReactElement => {
  // as: Root가 넣은 컨텍스트는 DateFieldApi임. 범위·날짜시각 필드에서는 쓰지 않음
  const field = useDateFieldContext() as DateFieldApi;
  const { value } = field;
  // Constraint: 치다 만 숫자는 picker에 이미 빈 값이라 picker를 거치면 바뀐 것이 없어 칸에 남음. 비울 때는 칸을 직접 비움
  const changeValue: PickerDateSource['changeValue'] = (next) => {
    if (next === null && value === null) {
      field.send({ type: 'value.sync', selected: null, entryCalendarId: field.entryCalendarId });
    } else source.changeValue(next);
  };
  return <PickerHint {...props} source={{ ...source, changeValue, field, value }} />;
};
