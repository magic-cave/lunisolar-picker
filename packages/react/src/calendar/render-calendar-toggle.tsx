import type { CalendarId } from '@lunisolar-picker/calendar';
import type { PickerContext } from '@lunisolar-picker/core';
import type { HTMLAttributes, ReactElement } from 'react';
import { type PartName, partAttributes, stateAttributes } from '../contract/data-attributes';
import { mergeProps } from '../utilities/merge-props';
import { type RenderProp, renderElement } from '../utilities/render-element';

type CalendarToggleInput<State> = {
  readonly context: PickerContext;
  readonly domProps: HTMLAttributes<HTMLDivElement>;
  readonly isDisabled: boolean;
  readonly onSelect: (calendarId: CalendarId) => void;
  readonly part: PartName;
  readonly render: RenderProp<HTMLAttributes<HTMLDivElement>, State> | undefined;
  readonly selectedCalendarId: CalendarId;
  readonly state: State;
};

// Goal: 달력·입력 칸·휠의 역법 버튼이 같은 모양과 역할을 씀. 역법이 하나면 고를 것이 없어 그리지 않음
export const renderCalendarToggle = <State,>({
  context,
  domProps,
  isDisabled,
  onSelect,
  part,
  render,
  selectedCalendarId,
  state,
}: CalendarToggleInput<State>): ReactElement | null => {
  if (context.calendars.length < 2) return null;
  // Constraint: Biome의 role 규칙은 JSX에 직접 쓴 role만 보므로 속성 객체로 펼침 (preflight 2.7)
  const groupProps = mergeProps(
    {
      role: 'group',
      ...partAttributes(part, { disabled: isDisabled }),
      children: context.calendars.map(({ id }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === selectedCalendarId}
          {...(isDisabled ? { 'aria-disabled': true } : {})}
          // Goal: theme은 aria가 아니라 data-selected로 고름 (preflight 1.3)
          {...stateAttributes({ selected: id === selectedCalendarId, disabled: isDisabled })}
          onClick={() => {
            if (!isDisabled) onSelect(id);
          }}
        >
          {context.locale.calendarNames[id]}
        </button>
      )),
    },
    domProps,
  );
  return renderElement('div', render, groupProps, state);
};
