import { en } from '@lunisolar-picker/core/locales/en';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { createRef, type FormEvent, type ReactElement, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Popover } from '../index';
import { clickNow } from '../testing/click-now';
import { clickToFocus } from '../testing/click-to-focus';
import { dispatchMousePointer } from '../testing/dispatch-mouse-pointer';
import { calendarButtonIn, calendarButtonsIn, pressedCalendarIn } from '../testing/entry-calendar-button';
import { expectNoAxeViolations } from '../testing/expect-accessible';
import { focusDirectly } from '../testing/focus-directly';
import { focusOnce } from '../testing/focus-once';
import { formElementOf } from '../testing/form-element';
import { FIXED_TODAY, KoreanProvider } from '../testing/korean-fixture';
import {
  endsWith,
  hiddenInputNamed,
  inputsNamed,
  openSheet,
  pressWithKeyboard,
  renderChipTrigger,
} from '../testing/picker-fixture';
import { pressKey } from '../testing/press-key';
import { settleEffects } from '../testing/settle-effects';
import { waitForSettling } from '../testing/wait-for-settling';
import { CounterpartDate, usePickerDate, WheelDatePicker, type WheelDatePickerProps } from './index';

const CHIP_PLACEHOLDER = '생년월일';
const FIELD_NAME = 'bornOn';
// Goal: 속도 계산에 쓰이는 이벤트 간격을 만들어 놓은 뒤에도 관성으로 굴러가게 함
const FLICK_MILLISECONDS = 30;
const FORM_LABEL = '가입 정보';
const NAME_LABEL = '이름';
const OUTSIDE_BUTTON_LABEL = '바깥';
const POPOVER_TRIGGER_LABEL = '가입 정보 열기';
const SUBMIT_LABEL = '저장';
// Goal: 시트 트리거 이름은 "보이는 값 + 동작 라벨"이므로 동작 라벨로 끝나는지로 찾음
const TRIGGER_NAME = endsWith(ko.labels.chooseDate);
const VALID_DETAILS = { validity: { isValid: true, reasons: [] } };

type MotionInput = {
  readonly column: Element;
  readonly itemNamed: (label: string) => Element;
};

type LunarPickerProps = Omit<WheelDatePickerProps, 'value'> & {
  // Goal: 있으면 앱처럼 값을 상태로 들고 알림을 그대로 되돌려 주는 제어 picker가 됨
  readonly initialValue?: string | undefined;
};

type SubmittedBirthDate = {
  readonly formValue: FormDataEntryValue | null;
  readonly stateValue: string | null;
};

type ControlledBirthFormProps = {
  readonly onSubmitBirthDate: (submitted: SubmittedBirthDate) => void;
  readonly onValueChange?: ((value: string | null) => void) | undefined;
};

const ControlledBirthForm = ({ onSubmitBirthDate, onValueChange }: ControlledBirthFormProps) => {
  const [bornOn, setBornOn] = useState<string | null>('1990-03-15');
  const submitBirthDate = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmitBirthDate({ formValue: new FormData(event.currentTarget).get(FIELD_NAME), stateValue: bornOn });
  };
  return (
    <form aria-label={FORM_LABEL} onSubmit={submitBirthDate}>
      <WheelDatePicker
        name={FIELD_NAME}
        value={bornOn}
        onValueChange={(next) => {
          setBornOn(next);
          onValueChange?.(next);
        }}
      />
      <button type="submit">{SUBMIT_LABEL}</button>
    </form>
  );
};

const LunarPicker = ({ initialValue, onValueChange, ...props }: LunarPickerProps) => {
  const [value, setValue] = useState<string | null | undefined>(initialValue);
  return (
    <KoreanProvider hasLunar>
      <WheelDatePicker
        {...props}
        value={value}
        onValueChange={(next, details) => {
          if (initialValue !== undefined) setValue(next);
          onValueChange?.(next, details);
        }}
      />
    </KoreanProvider>
  );
};

const DateSetter = ({ date }: { readonly date: string }): ReactElement => {
  const { setValue } = usePickerDate();
  return (
    <button type="button" data-testid="setter" onClick={() => setValue(date)}>
      {date}
    </button>
  );
};

const itemHeightOf = (item: Element): number => {
  if (!(item instanceof HTMLElement)) throw new Error('wheel item is not an HTML element');
  return item.offsetHeight;
};

const renderPicker = (element: ReactElement) => render(<KoreanProvider>{element}</KoreanProvider>);

describe('WheelDatePicker', () => {
  describe('inline', () => {
    it('renders year, month and day columns inline', async () => {
      const screen = await renderPicker(<WheelDatePicker defaultValue="1990-03-15" />);

      expect(screen.getByRole('spinbutton').all()).toHaveLength(3);
      await expect.element(screen.getByRole('group', { name: ko.labels.chooseDate })).toBeVisible();
    });

    it('reports a turned column at once', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(<WheelDatePicker defaultValue="1990-03-15" onValueChange={onValueChange} />);

      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('{ArrowUp}');

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1989-03-15', VALID_DETAILS]]);
    });

    it('forwards the labels and id to the wheel', async () => {
      const screen = await renderPicker(
        <WheelDatePicker id="born-on" aria-label="생일" aria-describedby="born-hint" />,
      );
      const wheel = screen.getByRole('group', { name: '생일' });

      await expect.element(wheel).toHaveAttribute('id', 'born-on');
      await expect.element(wheel).toHaveAttribute('aria-describedby', 'born-hint');
    });

    it.each([
      ['disabled', { disabled: true }, 'aria-disabled'],
      ['read-only', { readOnly: true }, 'aria-readonly'],
    ] as const)('passes %s to every column', async (_, stateProps, attribute) => {
      const screen = await renderPicker(<WheelDatePicker {...stateProps} />);

      const columns = screen.getByRole('spinbutton').all();
      expect(columns).toHaveLength(3);
      await Promise.all(columns.map((column) => expect.element(column).toHaveAttribute(attribute, 'true')));
    });

    it('focuses the first column through the ref', async () => {
      const ref = createRef<{ focus(): void }>();
      const screen = await renderPicker(<WheelDatePicker ref={ref} />);

      ref.current?.focus();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
    });

    it('reports leaving the wheel once', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <>
          <WheelDatePicker onBlur={onBlur} />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </>,
      );

      await clickToFocus(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await clickToFocus(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await focusDirectly(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });

    it('reports an unreadable value once', async () => {
      const onInvalidValue = vi.fn();
      await renderPicker(<WheelDatePicker value="1990-02-30" onInvalidValue={onInvalidValue} />);

      await expect.poll(() => onInvalidValue.mock.calls.length).toBe(1);
      await settleEffects();
      expect(onInvalidValue.mock.calls).toEqual([['1990-02-30', 'invalid-date']]);
    });
  });

  describe('sheet', () => {
    it('applies the wheel draft only after confirm in a sheet', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
      );

      await openSheet({
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
      });
      const yearColumn = screen.getByRole('spinbutton', { name: ko.labels.year });
      await focusDirectly(yearColumn);
      await userEvent.keyboard('{ArrowUp}');
      // Constraint: 휠은 정착 애니메이션(220ms)이 끝난 뒤 값을 확정하므로 확인 전에 확정을 기다림 (preflight 2.11). aria-valuenow는 연도가 아니라 항목 순번이라 보이는 글자로 기다림
      await expect.element(yearColumn).toHaveAttribute('aria-valuetext', '1989');
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();

      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.confirm }));

      expect(onValueChange).toHaveBeenCalledWith('1989-03-15', VALID_DETAILS);
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
    });

    it('confirms the shown date when the wheel was not turned', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(<WheelDatePicker presentation="sheet" onValueChange={onValueChange} />);

      await openSheet({
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
      });
      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.confirm }));

      expect(onValueChange.mock.calls).toEqual([[FIXED_TODAY, VALID_DETAILS]]);
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
    });

    it('confirms the date clamped into the limits for a value outside them', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker
          presentation="sheet"
          value="1990-03-15"
          min="2000-01-01"
          max="2010-12-31"
          onValueChange={onValueChange}
        />,
      );

      await openSheet({
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
      });
      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.confirm }));

      expect(onValueChange.mock.calls).toEqual([['2000-01-01', VALID_DETAILS]]);
    });

    it('starts the draft on the clamped date without marking it invalid', async () => {
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" value="1990-03-15" min="2000-01-01" max="2010-12-31" />,
      );

      await screen.getByRole('button', { name: TRIGGER_NAME }).click();

      const yearColumn = screen.getByRole('spinbutton', { name: ko.labels.year });
      await expect.element(yearColumn).toHaveAttribute('aria-valuetext', '2000');
      await expect.element(yearColumn).not.toHaveAttribute('aria-invalid');
      await expect.element(screen.getByRole('button', { name: ko.labels.confirm })).toBeEnabled();
    });

    it('disables confirm when the limits leave no day to pick', async () => {
      const screen = await renderPicker(<WheelDatePicker presentation="sheet" min="2010-01-01" max="2000-01-01" />);

      await screen.getByRole('button', { name: TRIGGER_NAME }).click();

      await expect.element(screen.getByRole('button', { name: ko.labels.confirm })).toBeDisabled();
    });

    it('closes on confirm without reporting the value it already has', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
      );

      await openSheet({
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
      });
      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.confirm }));

      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('drops the draft on cancel and shows the committed date on reopening', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
      );
      const trigger = screen.getByRole('button', { name: TRIGGER_NAME });

      await openSheet({ trigger, initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }) });
      const yearColumn = screen.getByRole('spinbutton', { name: ko.labels.year });
      await focusDirectly(yearColumn);
      await userEvent.keyboard('{ArrowUp}');
      await expect.element(yearColumn).toHaveAttribute('aria-valuetext', '1989');
      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.cancel }));
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await trigger.click();

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-valuetext', '1990');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    describe('while a column still moves', () => {
      const openMovingSheet = async (screen: Awaited<ReturnType<typeof renderPicker>>) => {
        await openSheet({
          trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
          initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
        });
        return {
          month: screen.getByRole('spinbutton', { name: ko.labels.month }).element(),
          year: screen.getByRole('spinbutton', { name: ko.labels.year }).element(),
        };
      };

      it.each([
        ['an arrow key', '1989-03-15', ({ column }: MotionInput) => pressKey(column, 'ArrowUp')],
        ['PageDown', '1995-03-15', ({ column }: MotionInput) => pressKey(column, 'PageDown')],
        [
          'typed digits',
          '1950-03-15',
          ({ column }: MotionInput) => {
            for (const digit of '1950') pressKey(column, digit);
          },
        ],
        [
          'a tapped item',
          '1992-03-15',
          ({ itemNamed }: MotionInput) => {
            dispatchMousePointer(itemNamed('1992'), 'pointerdown', { button: 0, buttons: 1, clientY: 0 });
            dispatchMousePointer(document, 'pointerup', { clientY: 0 });
          },
        ],
        [
          'the mouse wheel',
          '1993-03-15',
          ({ column, itemNamed }: MotionInput) =>
            column.dispatchEvent(
              new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: itemHeightOf(itemNamed('1990')) * 3 }),
            ),
        ],
      ])('confirms the item the year column is heading to after %s', async (_, expected, move) => {
        const onValueChange = vi.fn();
        const screen = await renderPicker(
          <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
        );
        const { year } = await openMovingSheet(screen);

        move({ column: year, itemNamed: (label) => screen.getByText(label).element() });
        clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());

        expect(onValueChange.mock.calls).toEqual([[expected, VALID_DETAILS]]);
        await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
        await waitForSettling();
        expect(onValueChange).toHaveBeenCalledTimes(1);
      });

      it('confirms where a flicked column is heading instead of where it was released', async () => {
        const onValueChange = vi.fn();
        const screen = await renderPicker(
          <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
        );
        await openMovingSheet(screen);
        const item = screen.getByText('1990').element();
        const itemHeight = itemHeightOf(item);

        dispatchMousePointer(item, 'pointerdown', { button: 0, buttons: 1, clientY: 0 });
        await new Promise((resolve) => setTimeout(resolve, FLICK_MILLISECONDS));
        dispatchMousePointer(document, 'pointermove', { buttons: 1, clientY: -itemHeight * 3 });
        dispatchMousePointer(document, 'pointerup', { clientY: -itemHeight * 3 });
        clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());

        // Constraint: 관성이 가는 거리는 실제 이벤트 간격에 달려 있어 연도를 고정하지 못함. 놓은 자리(1993)를 지나야 함
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(Number.parseInt(onValueChange.mock.calls[0]?.[0], 10)).toBeGreaterThan(1993);
      });

      it('keeps both turns when the year and month columns move together', async () => {
        const onValueChange = vi.fn();
        const screen = await renderPicker(
          <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
        );
        const { month, year } = await openMovingSheet(screen);

        pressKey(year, 'ArrowUp');
        pressKey(month, 'ArrowDown');
        clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());

        expect(onValueChange.mock.calls).toEqual([['1989-04-15', VALID_DETAILS]]);
      });

      // Constraint: 음력 1990년에는 윤5월이 있고 1989년에는 없어, 연도가 먼저 바뀌면 같은 자리의 달이 한 달 밀림
      it.each([
        ['6월', 2, '1989-07-17[u-ca=dangi]'],
        ['윤5월, which the new year lacks, as 5월', 1, '1989-06-18[u-ca=dangi]'],
      ])('keeps the lunar month %s when the year moves to one with other months', async (_, monthSteps, expected) => {
        const onValueChange = vi.fn();
        const screen = await render(
          <KoreanProvider hasLunar>
            <WheelDatePicker presentation="sheet" defaultValue="1990-06-07[u-ca=dangi]" onValueChange={onValueChange} />
          </KoreanProvider>,
        );
        const { month, year } = await openMovingSheet(screen);

        pressKey(year, 'ArrowUp');
        for (let step = 0; step < monthSteps; step += 1) pressKey(month, 'ArrowDown');
        clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());

        expect(onValueChange.mock.calls).toEqual([[expected, VALID_DETAILS]]);
      });

      it.each([
        [
          'cancel',
          (screen: Awaited<ReturnType<typeof renderPicker>>) =>
            clickNow(screen.getByRole('button', { name: ko.labels.cancel }).element()),
        ],
        [
          'the backdrop',
          () => clickNow(document.querySelector('[data-lsp-part="sheet-backdrop"]') ?? document.documentElement),
        ],
        ['Escape', () => pressKey(document.body, 'Escape')],
      ])('keeps the value when closed with %s', async (_, close) => {
        const onValueChange = vi.fn();
        const screen = await renderPicker(
          <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" onValueChange={onValueChange} />,
        );
        const { year } = await openMovingSheet(screen);

        pressKey(year, 'ArrowUp');
        close(screen);

        await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
        await waitForSettling();
        expect(onValueChange).not.toHaveBeenCalled();
      });
    });

    it('shows the value in the trigger with the given separator', async () => {
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" defaultValue="1990-03-15" separator="-" />,
      );

      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toHaveTextContent('1990-03-15');
    });

    it('names the sheet after the given label and focuses the trigger through the ref', async () => {
      const ref = createRef<{ focus(): void }>();
      const screen = await renderPicker(<WheelDatePicker presentation="sheet" aria-label="생일" ref={ref} />);
      const trigger = screen.getByRole('button', { name: '생일' });

      ref.current?.focus();
      await expect.element(trigger).toHaveFocus();
      await trigger.click();

      await expect.element(screen.getByRole('dialog', { name: '생일' })).toBeVisible();
    });

    it('renders an app trigger and reports an unreadable value once through it', async () => {
      const onInvalidValue = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker
          presentation="sheet"
          placeholder={CHIP_PLACEHOLDER}
          value="1990-02-30"
          onInvalidValue={onInvalidValue}
          renderTrigger={renderChipTrigger}
        />,
      );
      await expect.poll(() => onInvalidValue.mock.calls.length).toBe(1);

      await screen.getByRole('button', { name: CHIP_PLACEHOLDER }).click();
      await expect.element(screen.getByRole('dialog')).toBeVisible();
      await settleEffects();

      expect(onInvalidValue.mock.calls).toEqual([['1990-02-30', 'invalid-date']]);
    });

    it('cannot be opened or focused while disabled', async () => {
      const screen = await renderPicker(<WheelDatePicker presentation="sheet" disabled />);

      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toBeDisabled();
    });

    it('keeps the read-only sheet trigger focusable through the ref without opening the sheet', async () => {
      const ref = createRef<{ focus(): void }>();
      const onOpenChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker
          presentation="sheet"
          readOnly
          defaultValue="1990-03-15"
          ref={ref}
          onOpenChange={onOpenChange}
        />,
      );
      const trigger = screen.getByRole('button', { name: TRIGGER_NAME });
      await expect.element(trigger).toHaveAttribute('aria-disabled', 'true');

      ref.current?.focus();
      await expect.element(trigger).toHaveFocus();
      await trigger.click({ force: true });
      await settleEffects();

      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('clear', () => {
    it.each([
      ['with a value', { defaultValue: '1990-03-15' }, true],
      ['while empty', {}, false],
      ['while disabled', { defaultValue: '1990-03-15', disabled: true }, false],
      ['while read-only', { defaultValue: '1990-03-15', readOnly: true }, false],
      ['when turned off', { defaultValue: '1990-03-15', isClearable: false }, false],
    ] as const)('shows the sheet clear button %s', async (_, stateProps, isShown) => {
      const screen = await renderPicker(<WheelDatePicker presentation="sheet" {...stateProps} />);
      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toBeInTheDocument();

      const clear = screen.getByRole('button', { name: ko.labels.clear });
      if (isShown) await expect.element(clear).toBeVisible();
      else await expect.element(clear).not.toBeInTheDocument();
    });

    it('empties a sheet value once, returns focus to the trigger and leaves a required form invalid', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker
            presentation="sheet"
            name={FIELD_NAME}
            required
            placeholder={CHIP_PLACEHOLDER}
            defaultValue="1990-03-15"
            onValueChange={onValueChange}
          />
        </form>,
      );
      const form = formElementOf(screen.getByRole('form', { name: FORM_LABEL }));
      expect(form.checkValidity()).toBe(true);

      await screen.getByRole('button', { name: ko.labels.clear }).click();

      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toHaveFocus();
      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toHaveTextContent(CHIP_PLACEHOLDER);
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([[null, VALID_DETAILS]]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
      expect(form.checkValidity()).toBe(false);
    });

    it('empties an inline value and moves focus to the first column of the reset wheel', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker name={FIELD_NAME} defaultValue="1990-03-15" onValueChange={onValueChange} />,
      );

      await screen.getByRole('button', { name: ko.labels.clear }).click();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-valuetext', FIXED_TODAY.slice(0, 4));
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([[null, VALID_DETAILS]]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
    });
  });

  describe('initial date', () => {
    const yearColumnIn = (screen: Awaited<ReturnType<typeof renderPicker>>) =>
      screen.getByRole('spinbutton', { name: ko.labels.year });

    it('opens an empty sheet on it and saves it only on confirm', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <WheelDatePicker presentation="sheet" initialDate="1990-01-01" onValueChange={onValueChange} />,
      );

      await openSheet({
        initialFocus: yearColumnIn(screen),
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
      });
      await expect.element(yearColumnIn(screen)).toHaveAttribute('aria-valuetext', '1990');
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
      await pressWithKeyboard(screen.getByRole('button', { name: ko.labels.confirm }));

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-01-01', VALID_DETAILS]]);
    });

    it('returns an inline wheel to it after clearing', async () => {
      const screen = await renderPicker(
        <WheelDatePicker name={FIELD_NAME} defaultValue="2001-03-15" initialDate="1990-01-01" />,
      );
      await expect.element(yearColumnIn(screen)).toHaveAttribute('aria-valuetext', '2001');

      await screen.getByRole('button', { name: ko.labels.clear }).click();

      await expect.element(yearColumnIn(screen)).toHaveAttribute('aria-valuetext', '1990');
      await settleEffects();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
    });

    it('returns an inline wheel to it after a form reset', async () => {
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker name={FIELD_NAME} initialDate="1990-01-01" />
        </form>,
      );
      await focusDirectly(yearColumnIn(screen));
      await userEvent.keyboard('{ArrowUp}');
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1989-01-01');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.element(yearColumnIn(screen)).toHaveAttribute('aria-valuetext', '1990');
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('');
    });
  });

  describe('entry calendar changed by the app', () => {
    const openWheel = async (screen: Awaited<ReturnType<typeof renderPicker>>): Promise<void> =>
      openSheet({
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
      });
    const expectShownDate = async (
      screen: Awaited<ReturnType<typeof renderPicker>>,
      [year, month, day]: readonly [string, string, string],
    ): Promise<void> => {
      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-valuetext', year);
      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.month }))
        .toHaveAttribute('aria-valuetext', month);
      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.day }))
        .toHaveAttribute('aria-valuetext', day);
    };

    it.each([
      ['a controlled', { initialValue: '1990-05-05' }],
      ['an uncontrolled', { defaultValue: '1990-05-05' }],
    ])('reports %s value of a closed sheet once as the same day and reopens on it', async (_, valueProps) => {
      const onEntryCalendarChange = vi.fn();
      const onValueChange = vi.fn();
      const props = { ...valueProps, onEntryCalendarChange, onValueChange, presentation: 'sheet' } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);

      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-05[u-ca=dangi]', VALID_DETAILS]]);
      await openWheel(screen);
      await expectShownDate(screen, ['1990', '4월', '11']);
      await settleEffects();
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onEntryCalendarChange).not.toHaveBeenCalled();
    });

    it('lets the reopened sheet pick a 30th lunar day', async () => {
      const onValueChange = vi.fn();
      const props = { initialValue: '1990-06-21', onValueChange, presentation: 'sheet' } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);
      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);
      await openWheel(screen);
      await expectShownDate(screen, ['1990', '5월', '29']);

      pressKey(screen.getByRole('spinbutton', { name: ko.labels.day }).element(), 'ArrowDown');
      clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());

      expect(onValueChange.mock.calls.at(-1)).toEqual(['1990-06-22[u-ca=dangi]', VALID_DETAILS]);
    });

    it.each(['inline', 'sheet'] as const)(
      'keeps the calendar of the value on mount without reporting it (%s)',
      async (presentation) => {
        const onValueChange = vi.fn();
        const screen = await render(
          <LunarPicker
            presentation={presentation}
            entryCalendar="gregory"
            initialValue="1990-05-05[u-ca=dangi]"
            onValueChange={onValueChange}
          />,
        );

        if (presentation === 'sheet') await openWheel(screen);

        await expectShownDate(screen, ['1990', '4월', '11']);
        await settleEffects();
        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    it('changes only the draft while the sheet is open and reports the new notation on confirm', async () => {
      const onValueChange = vi.fn();
      const props = { initialValue: '1990-05-05', onValueChange, presentation: 'sheet' } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);
      await openWheel(screen);

      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

      await expectShownDate(screen, ['1990', '4월', '11']);
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
      clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([['1990-05-05[u-ca=dangi]', VALID_DETAILS]]);
    });

    it('opens on the new calendar when the app opens the sheet in the same update', async () => {
      const onValueChange = vi.fn();
      const props = { initialValue: '1990-05-05', onValueChange, presentation: 'sheet' } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" open={false} />);

      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" open />);

      await expectShownDate(screen, ['1990', '4월', '11']);
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([['1990-05-05[u-ca=dangi]', VALID_DETAILS]]);
    });

    it('reports the day in the new calendar when the app closes the sheet in the same update', async () => {
      const onValueChange = vi.fn();
      const props = { initialValue: '1990-05-05', onValueChange, presentation: 'sheet' } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" open />);
      await expectShownDate(screen, ['1990', '5월', '5']);

      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" open={false} />);

      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([['1990-05-05[u-ca=dangi]', VALID_DETAILS]]);
    });

    it.each(['inline', 'sheet'] as const)(
      'keeps the value the app supplies together with another entry calendar (%s)',
      async (presentation) => {
        const onValueChange = vi.fn();
        const pickerWith = (value: string, entryCalendar: 'dangi' | 'gregory') => (
          <KoreanProvider hasLunar>
            <WheelDatePicker
              name={FIELD_NAME}
              presentation={presentation}
              entryCalendar={entryCalendar}
              value={value}
              onValueChange={onValueChange}
            />
          </KoreanProvider>
        );
        const screen = await render(pickerWith('1990-05-05', 'gregory'));

        await screen.rerender(pickerWith('1991-05-05', 'dangi'));

        await settleEffects();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(hiddenInputNamed(FIELD_NAME).value).toBe('1991-05-05');
      },
    );

    it.each(['inline', 'sheet'] as const)('reports nothing while the value is empty (%s)', async (presentation) => {
      const onValueChange = vi.fn();
      const props = { onValueChange, presentation } as const;
      const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);

      await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

      if (presentation === 'sheet') await openWheel(screen);
      await expectShownDate(screen, ['2026', '9월', '4']);
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each(['inline', 'sheet'] as const)(
      'reports null and the reason when the new calendar cannot express the day (%s)',
      async (presentation) => {
        const onValueChange = vi.fn();
        const props = { initialValue: '2060-05-05', onValueChange, presentation } as const;
        const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);

        await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

        await expect
          .poll(() => onValueChange.mock.calls)
          .toEqual([[null, { validity: { isValid: false, reasons: ['outside-calendar-range'] } }]]);
      },
    );

    describe('keeping the numbers', () => {
      it.each([
        ['the same numbers', '1990-05-05', '1990-05-28[u-ca=dangi]', '5'],
        ['the nearest day for a 31st', '1990-05-31', '1990-06-22[u-ca=dangi]', '30'],
      ])('moves a closed sheet to %s and reopens on it', async (_, initialValue, reported, day) => {
        const onEntryCalendarChange = vi.fn();
        const onValueChange = vi.fn();
        const props = {
          calendarSwitch: 'keep-numbers',
          initialValue,
          onEntryCalendarChange,
          onValueChange,
          presentation: 'sheet',
        } as const;
        const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);

        await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

        await expect.poll(() => onValueChange.mock.calls).toEqual([[reported, VALID_DETAILS]]);
        await openWheel(screen);
        await expectShownDate(screen, ['1990', '5월', day]);
        await settleEffects();
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onEntryCalendarChange).not.toHaveBeenCalled();
      });

      it.each(['inline', 'sheet'] as const)('stops at max like a turned wheel (%s)', async (presentation) => {
        const onValueChange = vi.fn();
        const props = {
          calendarSwitch: 'keep-numbers',
          initialValue: '1990-05-05',
          max: '1990-05-10',
          onValueChange,
          presentation,
        } as const;
        const screen = await render(<LunarPicker {...props} entryCalendar="gregory" />);

        await screen.rerender(<LunarPicker {...props} entryCalendar="dangi" />);

        await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-10[u-ca=dangi]', VALID_DETAILS]]);
      });

      it('shows the moved day in the hint of an open sheet and reports it on confirm', async () => {
        const onEntryCalendarChange = vi.fn();
        const onValueChange = vi.fn();
        const screen = await render(
          <LunarPicker
            calendarSwitch="keep-numbers"
            hint={<CounterpartDate />}
            initialValue="1990-05-05"
            presentation="sheet"
            {...{ onEntryCalendarChange, onValueChange }}
          />,
        );
        await openWheel(screen);

        await userEvent.click(calendarButtonIn('wheel-calendar-toggle', 'dangi'));

        await expect
          .poll(() => document.querySelector('[data-lsp-part="counterpart-date"]')?.textContent)
          .toBe('양력 1990년 5월 28일 월요일');
        expect(onValueChange).not.toHaveBeenCalled();
        clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());
        await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
        await settleEffects();
        expect(onValueChange.mock.calls).toEqual([['1990-05-28[u-ca=dangi]', VALID_DETAILS]]);
        expect(onEntryCalendarChange.mock.calls).toEqual([['dangi']]);
      });
    });
  });

  describe('solar and lunar buttons', () => {
    const TOGGLE = 'wheel-calendar-toggle';
    const { dangi: LUNAR_NAME, gregory: SOLAR_NAME } = ko.calendarNames;
    const LEAP_FIFTH_MONTH = ko.formatMonthName({ year: 1990, monthCode: 'M05L' }, 'dangi');
    const monthOptions = (): (string | null)[] =>
      Array.from(
        document
          .querySelectorAll('[data-lsp-part="wheel-column"]')[1]
          ?.querySelectorAll('[data-lsp-part="wheel-item"]') ?? [],
        (item) => item.textContent,
      );
    const openWheel = async (screen: Awaited<ReturnType<typeof renderPicker>>): Promise<void> => {
      await screen.getByRole('button', { name: TRIGGER_NAME }).click();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toBeInTheDocument();
    };

    it('lists the leap month of the year after switching an inline wheel', async () => {
      const onEntryCalendarChange = vi.fn();
      const onValueChange = vi.fn();
      await render(<LunarPicker defaultValue="1990-06-23" {...{ onEntryCalendarChange, onValueChange }} />);
      expect(monthOptions()).not.toContain(LEAP_FIFTH_MONTH);

      await userEvent.click(calendarButtonIn(TOGGLE, 'dangi'));

      await expect.poll(monthOptions).toContain(LEAP_FIFTH_MONTH);
      expect(pressedCalendarIn(TOGGLE)).toBe(LUNAR_NAME);
      expect(onEntryCalendarChange.mock.calls).toEqual([['dangi']]);
      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-06-23[u-ca=dangi]', VALID_DETAILS]]);
    });

    it('switches only the draft in a sheet and reports the calendar and the value on confirm', async () => {
      const onEntryCalendarChange = vi.fn();
      const onValueChange = vi.fn();
      const screen = await render(
        <LunarPicker presentation="sheet" initialValue="1990-06-23" {...{ onEntryCalendarChange, onValueChange }} />,
      );
      expect(calendarButtonsIn(TOGGLE)).toEqual([]);
      await openWheel(screen);

      await userEvent.click(calendarButtonIn(TOGGLE, 'dangi'));

      await expect.poll(monthOptions).toContain(LEAP_FIFTH_MONTH);
      await settleEffects();
      expect(onEntryCalendarChange).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
      clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      expect(onEntryCalendarChange.mock.calls).toEqual([['dangi']]);
      expect(onValueChange.mock.calls).toEqual([['1990-06-23[u-ca=dangi]', VALID_DETAILS]]);
    });

    it('keeps the value and the calendar when the sheet is cancelled after a switch', async () => {
      const onEntryCalendarChange = vi.fn();
      const onValueChange = vi.fn();
      const screen = await render(
        <LunarPicker presentation="sheet" initialValue="1990-06-23" {...{ onEntryCalendarChange, onValueChange }} />,
      );
      await openWheel(screen);
      await userEvent.click(calendarButtonIn(TOGGLE, 'dangi'));
      await expect.poll(() => pressedCalendarIn(TOGGLE)).toBe(LUNAR_NAME);

      clickNow(screen.getByRole('button', { name: ko.labels.cancel }).element());
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await openWheel(screen);

      expect(pressedCalendarIn(TOGGLE)).toBe(SOLAR_NAME);
      expect(onEntryCalendarChange).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each(['inline', 'sheet'] as const)(
      'draws no buttons when the app sets entryCalendar, unless asked to (%s)',
      async (presentation) => {
        const props = { entryCalendar: 'dangi', presentation } as const;
        const screen = await render(<LunarPicker {...props} />);
        if (presentation === 'sheet') await openWheel(screen);
        expect(calendarButtonsIn(TOGGLE)).toEqual([]);

        await screen.rerender(<LunarPicker {...props} showsCalendarToggle />);

        await expect.poll(() => pressedCalendarIn(TOGGLE)).toBe(LUNAR_NAME);
      },
    );

    it('draws no buttons or wrapper when showsCalendarToggle is false or there is one calendar', async () => {
      await render(<LunarPicker showsCalendarToggle={false} />);
      await renderPicker(<WheelDatePicker />);

      expect(calendarButtonsIn(TOGGLE)).toEqual([]);
      expect(document.querySelector('[data-lsp-part="wheel-date-panel"]')).toBeNull();
    });

    it.each([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
    ])('ignores a press and says so to assistive technology while %s', async (_, props) => {
      const onValueChange = vi.fn();
      await render(<LunarPicker initialValue="1990-06-23" onValueChange={onValueChange} {...props} />);
      const lunarButton = calendarButtonIn(TOGGLE, 'dangi');
      expect(lunarButton.getAttribute('aria-disabled')).toBe('true');

      lunarButton.click();
      await settleEffects();

      expect(pressedCalendarIn(TOGGLE)).toBe(SOLAR_NAME);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('leaves the first focus of an app popover to the control before an inline wheel', async () => {
      const screen = await render(
        <Popover.Root>
          <Popover.Trigger>{POPOVER_TRIGGER_LABEL}</Popover.Trigger>
          <Popover.Content aria-label={FORM_LABEL}>
            <input aria-label={NAME_LABEL} />
            <LunarPicker />
          </Popover.Content>
        </Popover.Root>,
      );

      await screen.getByRole('button', { name: POPOVER_TRIGGER_LABEL }).click();

      await expect.element(screen.getByRole('textbox', { name: NAME_LABEL })).toHaveFocus();
      expect(calendarButtonsIn(TOGGLE)).toHaveLength(2);
    });

    it('has no axe violations inline', async () => {
      await render(<LunarPicker initialValue="1990-06-23" />);

      await expectNoAxeViolations(document.body);
    });
  });

  describe('hint', () => {
    const HINT_SELECTOR = '[data-lsp-part="picker-hint"]';
    const LUNAR_VALUE = '1990-05-05[u-ca=dangi]';
    const hintText = (): string | null | undefined => document.querySelector(HINT_SELECTOR)?.textContent;
    const openWheel = async (screen: Awaited<ReturnType<typeof render>>): Promise<void> => {
      await openSheet({
        initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
        trigger: screen.getByRole('button', { name: TRIGGER_NAME }),
      });
    };

    it('names the calendar of a lunar value in the sheet trigger', async () => {
      const screen = await render(<LunarPicker presentation="sheet" defaultValue={LUNAR_VALUE} />);

      await expect.element(screen.getByRole('button', { name: TRIGGER_NAME })).toHaveTextContent('음력 1990. 04. 11');
    });

    it('follows the draft above the confirm button before it is confirmed', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <LunarPicker
          presentation="sheet"
          defaultValue={LUNAR_VALUE}
          hint={<CounterpartDate />}
          onValueChange={onValueChange}
        />,
      );
      expect(document.querySelector(HINT_SELECTOR)).toBeNull();
      await openWheel(screen);
      expect(hintText()).toBe('양력 1990년 5월 5일 토요일');
      expect(document.querySelector(HINT_SELECTOR)?.nextElementSibling?.getAttribute('data-lsp-part')).toBe(
        'picker-footer',
      );

      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(hintText).toBe('양력 1990년 5월 6일 일요일');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('shows the day an empty sheet would confirm', async () => {
      const screen = await render(<LunarPicker presentation="sheet" hint={<CounterpartDate />} />);

      await openWheel(screen);

      expect(hintText()).toBe('음력 2026년 9월 4일 수요일');
    });

    it('stays empty under an inline wheel until a day is chosen', async () => {
      const screen = await render(<LunarPicker hint={<CounterpartDate />} />);
      expect(hintText()).toBe('');

      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(hintText).toBe('음력 2026년 9월 5일 목요일');
    });

    it('announces only the day where the wheel stops', async () => {
      const screen = await render(<LunarPicker defaultValue={LUNAR_VALUE} hint={<CounterpartDate />} />);
      const announced: (string | null)[] = [];
      const liveLine = document.querySelector(`${HINT_SELECTOR} [aria-live="polite"]`);
      if (!liveLine) throw new Error('the hint has no live line');
      const observer = new MutationObserver(() => announced.push(liveLine.textContent));
      observer.observe(liveLine, { characterData: true, childList: true, subtree: true });

      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
      await waitForSettling();
      observer.disconnect();

      expect(announced).toEqual(['양력 1990년 5월 8일 화요일']);
    });

    it.each(['inline', 'sheet'] as const)('describes the wheel (%s)', async (presentation) => {
      const screen = await render(<LunarPicker presentation={presentation} hint={<CounterpartDate />} />);
      if (presentation === 'sheet') await openWheel(screen);

      expect(document.querySelector('[data-lsp-part="wheel"]')?.getAttribute('aria-describedby')).toBe(
        document.querySelector(HINT_SELECTOR)?.id,
      );
    });

    it('moves only the draft of a sheet to a date the hint puts in', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <LunarPicker
          presentation="sheet"
          defaultValue={LUNAR_VALUE}
          hint={<DateSetter date="1990-06-23[u-ca=dangi]" />}
          onValueChange={onValueChange}
        />,
      );
      await openWheel(screen);

      clickNow(screen.getByTestId('setter').element());

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.month }))
        .toHaveAttribute('aria-valuetext', '윤5월');
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
      clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());
      expect(onValueChange.mock.calls).toEqual([['1990-06-23[u-ca=dangi]', VALID_DETAILS]]);
    });

    it('turns an inline wheel to a date the hint puts in and reports it once', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <LunarPicker
          initialValue={LUNAR_VALUE}
          hint={<DateSetter date="1990-06-23" />}
          onValueChange={onValueChange}
        />,
      );

      clickNow(screen.getByTestId('setter').element());

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.month }))
        .toHaveAttribute('aria-valuetext', '6월');
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([['1990-06-23', VALID_DETAILS]]);
      expect(pressedCalendarIn('wheel-calendar-toggle')).toBe(ko.calendarNames.gregory);
    });

    it('has no axe violations in a sheet', async () => {
      const screen = await render(
        <LunarPicker presentation="sheet" defaultValue={LUNAR_VALUE} hint={<CounterpartDate />} />,
      );
      await openWheel(screen);

      await expectNoAxeViolations(document.body);
    });
  });

  describe('form', () => {
    it.each(['inline', 'sheet'] as const)(
      'keeps an uncontrolled %s value as the same gregorian day when its calendar is removed',
      async (presentation) => {
        const onInvalidValue = vi.fn();
        const onValueChange = vi.fn();
        const pickerIn = (hasLunar: boolean) => (
          <KoreanProvider hasLunar={hasLunar}>
            <WheelDatePicker
              presentation={presentation}
              name={FIELD_NAME}
              defaultValue="1990-06-22[u-ca=dangi]"
              onInvalidValue={onInvalidValue}
              onValueChange={onValueChange}
            />
          </KoreanProvider>
        );
        const screen = await render(pickerIn(true));
        await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1990-06-22[u-ca=dangi]');

        await screen.rerender(pickerIn(false));

        await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1990-06-22');
        await settleEffects();
        expect(onInvalidValue).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['inline', 'inline'],
      ['sheet', 'sheet'],
    ] as const)('submits the value through a single input %s', async (_, presentation) => {
      const screen = await renderPicker(
        <form>
          <WheelDatePicker presentation={presentation} name={FIELD_NAME} defaultValue="1990-03-15" />
        </form>,
      );
      if (presentation === 'sheet') await screen.getByRole('button', { name: TRIGGER_NAME }).click();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toBeVisible();

      expect(inputsNamed(FIELD_NAME).map((input) => input.value)).toEqual(['1990-03-15']);
    });

    it.each([
      [
        'the submit button',
        (screen: Awaited<ReturnType<typeof renderPicker>>) =>
          clickNow(screen.getByRole('button', { name: SUBMIT_LABEL }).element()),
      ],
      [
        'requestSubmit()',
        (screen: Awaited<ReturnType<typeof renderPicker>>) =>
          formElementOf(screen.getByRole('form', { name: FORM_LABEL })).requestSubmit(),
      ],
    ])('submits the dates moving columns are heading to through %s', async (_, submit) => {
      const onSubmitBirthDate = vi.fn();
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <ControlledBirthForm onSubmitBirthDate={onSubmitBirthDate} onValueChange={onValueChange} />,
      );

      pressKey(screen.getByRole('spinbutton', { name: ko.labels.year }).element(), 'ArrowUp');
      pressKey(screen.getByRole('spinbutton', { name: ko.labels.month }).element(), 'ArrowDown');
      submit(screen);

      expect(onSubmitBirthDate.mock.calls).toEqual([[{ formValue: '1989-04-15', stateValue: '1989-04-15' }]]);
      const reportedBeforeSettling = onValueChange.mock.calls.length;
      await waitForSettling();
      expect(onValueChange).toHaveBeenCalledTimes(reportedBeforeSettling);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('1989-04-15');
    });

    it('blocks submission while required and empty and hands validation focus to the wheel', async () => {
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker name={FIELD_NAME} required />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </form>,
      );
      expect(formElementOf(screen.getByRole('form', { name: FORM_LABEL })).checkValidity()).toBe(false);
      await focusOnce(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      // Constraint: Firefox는 창에 포커스가 없으면 .focus()의 focus 이벤트를 빠뜨릴 때가 있어, 브라우저가 검증 메시지용으로 보내는 focusin을 직접 발생시킴
      hiddenInputNamed(FIELD_NAME).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
    });

    it('returns to the default value on form reset and reports it once', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker name={FIELD_NAME} defaultValue="1990-03-15" onValueChange={onValueChange} />
        </form>,
      );
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('{ArrowUp}');
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1989-03-15');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-valuetext', '1990');
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([
        ['1989-03-15', VALID_DETAILS],
        ['1990-03-15', VALID_DETAILS],
      ]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('1990-03-15');
    });

    it('shows today again after a form reset to an empty default', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker name={FIELD_NAME} onValueChange={onValueChange} />
        </form>,
      );
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('{ArrowUp}');
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('2025-10-14');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-valuetext', '2026');
      await expect.poll(() => onValueChange.mock.calls.at(-1)).toEqual([null, VALID_DETAILS]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
    });

    it('ignores form reset while controlled', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <WheelDatePicker name={FIELD_NAME} value="1990-03-15" onValueChange={onValueChange} />
        </form>,
      );

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();
      await settleEffects();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('1990-03-15');
    });
  });

  it('has no axe violations on the value trigger and with the sheet open', async () => {
    const screen = await render(
      <WheelDatePicker presentation="sheet" locale={en} today={FIXED_TODAY} defaultValue="1990-03-15" />,
    );
    const trigger = screen.getByRole('button', { name: endsWith(en.labels.chooseDate) });
    // Constraint: 시트가 열리면 트리거가 inert라 axe가 보지 않으므로 닫힌 트리거를 먼저 검사함
    await expectNoAxeViolations(screen.container);

    await trigger.click();
    await expect.element(screen.getByRole('dialog')).toBeVisible();

    await expectNoAxeViolations(document.body);
  });

  it('has no axe violations inline', async () => {
    const screen = await render(<WheelDatePicker locale={en} today={FIXED_TODAY} defaultValue="1990-03-15" />);
    await expect.element(screen.getByRole('group', { name: en.labels.chooseDate })).toBeVisible();

    await expectNoAxeViolations(screen.container);
  });
});
