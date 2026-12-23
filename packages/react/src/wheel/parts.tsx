import type { ColumnOption } from '@lunisolar-picker/core';
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
} from 'react';
import { renderCalendarToggle } from '../calendar/render-calendar-toggle';
import { partAttributes } from '../contract/data-attributes';
import { AUTOFOCUS_ATTRIBUTE } from '../focus/focusable-elements';
import { mergeProps } from '../utilities/merge-props';
import type { RenderProp } from '../utilities/render-element';
import { HiddenInput as HiddenInputElement, type HiddenInputProps } from '../value/hidden-input';
import { type UseWheelProps, useWheel, type WheelApi } from './use-wheel';
import type { WheelDateApi } from './use-wheel-date';
import { WheelRootContext } from './wheel-root-context';

export interface CalendarToggleProps extends HTMLAttributes<HTMLDivElement> {
  readonly render?: RenderProp<HTMLAttributes<HTMLDivElement>, WheelDateApi> | undefined;
  readonly wheel: WheelDateApi;
}

export interface ColumnProps<Value> extends UseWheelProps<Value> {
  readonly className?: string | undefined;
  // Goal: 앞에 다른 버튼이 있어도 팝오버·시트가 열릴 때 이 열에 포커스가 가게 함
  readonly hasAutofocus?: boolean | undefined;
  readonly style?: CSSProperties | undefined;
  readonly renderItem?: ((option: ColumnOption<Value>, isSelected: boolean) => ReactNode) | undefined;
}

export interface ItemProps {
  readonly wheel: WheelApi;
  readonly index: number;
  readonly children?: ReactNode;
}

export interface RootProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
  // Goal: 안의 모든 열을 한꺼번에 막음. 열마다 준 disabled·readOnly와 합쳐짐
  readonly disabled?: boolean | undefined;
  // Goal: Root의 data-invalid와 함께 안의 모든 열에 aria-invalid를 달아 보조기술에도 알림
  readonly invalid?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export const Root = ({ children, disabled, invalid, readOnly, ...props }: RootProps): ReactElement => {
  const isDisabled = disabled === true;
  const isReadOnly = readOnly === true;
  const isInvalid = invalid === true;
  const rootState = useMemo(() => ({ isDisabled, isInvalid, isReadOnly }), [isDisabled, isInvalid, isReadOnly]);
  const rootAttributes = partAttributes('wheel', {
    disabled: isDisabled,
    invalid: isInvalid,
    readonly: isReadOnly,
  });
  return (
    <WheelRootContext value={rootState}>
      <div {...mergeProps({ role: 'group', ...rootAttributes }, props)}>{children}</div>
    </WheelRootContext>
  );
};

// Constraint: Wheel.Root는 날짜 휠인지 모르고 열만 담으므로 useWheelDate의 결과를 받음. Root는 높이가 정해져 있어 그 밖에 둠
export const CalendarToggle = ({ render, wheel, ...domProps }: CalendarToggleProps): ReactElement | null =>
  renderCalendarToggle({
    context: wheel.context,
    domProps,
    isDisabled: wheel.isDisabled || wheel.isReadOnly,
    onSelect: wheel.setEntryCalendar,
    part: 'wheel-calendar-toggle',
    render,
    selectedCalendarId: wheel.entryCalendarId,
    state: wheel,
  });

export const Column = <Value,>({
  className,
  hasAutofocus,
  renderItem,
  style,
  ...props
}: ColumnProps<Value>): ReactElement => {
  const root = useContext(WheelRootContext);
  const wheel = useWheel({
    ...props,
    disabled: props.disabled === true || root.isDisabled,
    invalid: props.invalid === true || root.isInvalid,
    readOnly: props.readOnly === true || root.isReadOnly,
  });
  const { start, end } = wheel.renderedRange;
  const indexes = Array.from({ length: Math.max(end - start + 1, 0) }, (_, offset) => start + offset);
  return (
    <div
      {...mergeProps(wheel.getColumnProps(), { className, style })}
      {...(hasAutofocus ? { [AUTOFOCUS_ATTRIBUTE]: '' } : {})}
    >
      <div {...wheel.getTrackProps()}>
        {indexes.map((index) => {
          const option = props.options[index];
          return (
            <Item key={index} wheel={wheel} index={index}>
              {renderItem && option ? renderItem(option, index === wheel.selectedIndex) : undefined}
            </Item>
          );
        })}
      </div>
    </div>
  );
};

// Goal: 휠로 고른 날을 네이티브 form 제출·required 검증·reset에 연결함. useWheelDate의 getHiddenInputProps()를 그대로 펼침
export const HiddenInput = (props: HiddenInputProps): ReactElement | null => <HiddenInputElement {...props} />;

export const Highlight = (props: HTMLAttributes<HTMLDivElement>): ReactElement => (
  <div {...mergeProps({ 'aria-hidden': true, ...partAttributes('wheel-highlight') }, props)} />
);

export const Item = ({ wheel, index, children }: ItemProps): ReactElement => {
  const itemProps = wheel.getItemProps(index);
  return <div {...itemProps}>{children ?? itemProps.children}</div>;
};
