import { en } from '@lunisolar-picker/core/locales/en';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { createRef, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { clickToFocus } from '../testing/click-to-focus';
import { dispatchPaste } from '../testing/dispatch-paste';
import { calendarButtonIn, calendarButtonsIn, pressedCalendarIn } from '../testing/entry-calendar-button';
import { expectNoAxeViolations } from '../testing/expect-accessible';
import { focusDirectly } from '../testing/focus-directly';
import { focusOnce } from '../testing/focus-once';
import { formElementOf } from '../testing/form-element';
import { dayLabel, FIXED_TODAY, KoreanProvider } from '../testing/korean-fixture';
import { hiddenInputNamed, inputsNamed, renderChipTrigger, stubCoarseNarrowScreen } from '../testing/picker-fixture';
import { dispatchPointer } from '../testing/pointer';
import { settleEffects } from '../testing/settle-effects';
import { CounterpartDate, DatePicker, type DatePickerProps, usePickerDate } from './index';

const CHIP_PLACEHOLDER = '설치일';
const FIELD_NAME = 'installedOn';
const FORM_LABEL = '설치 정보';
const OUTSIDE_BUTTON_LABEL = '바깥';
const POPOVER_OFFSET_PIXELS = 8;
const VALID_DETAILS = { validity: { isValid: true, reasons: [] } };

const DateSetter = ({ date }: { readonly date: string | null }): ReactElement => {
  const { setValue, validity, value } = usePickerDate();
  return (
    <button type="button" data-testid="setter" onClick={() => setValue(date)}>
      {`${value} ${validity.reasons.join()}`}
    </button>
  );
};

const renderPicker = (element: ReactElement) => render(<KoreanProvider>{element}</KoreanProvider>);

describe('DatePicker', () => {
  describe('immediate mode', () => {
    it('opens the calendar from the trigger, selects a day and closes', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(<DatePicker presentation="popover" onValueChange={onValueChange} />);

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();

      expect(onValueChange).toHaveBeenCalledWith('2026-10-20', VALID_DETAILS);
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('20');
    });

    it('closes when the selected day is picked again without reporting a change', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <DatePicker presentation="popover" defaultValue="2026-10-20" onValueChange={onValueChange} />,
      );

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();

      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('confirm mode', () => {
    it('waits for the confirm button', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          commitMode="confirm"
          defaultValue="2026-10-01"
          onValueChange={onValueChange}
        />,
      );

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();

      await screen.getByRole('button', { name: ko.labels.confirm }).click();
      expect(onValueChange).toHaveBeenCalledWith('2026-10-20', VALID_DETAILS);
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('20');
    });

    it('drops an unconfirmed pick when cancelled and shows the committed day on reopening', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          commitMode="confirm"
          defaultValue="2026-10-01"
          onValueChange={onValueChange}
        />,
      );
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });

      await trigger.click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();
      await screen.getByRole('button', { name: ko.labels.cancel }).click();
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await trigger.click();

      await expect
        .element(screen.getByRole('gridcell', { name: dayLabel('2026-10-01') }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(screen.getByRole('gridcell', { name: dayLabel('2026-10-20') }))
        .toHaveAttribute('aria-selected', 'false');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('disables confirm until a day is picked', async () => {
      const screen = await renderPicker(<DatePicker presentation="popover" commitMode="confirm" />);

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.element(screen.getByRole('button', { name: ko.labels.confirm })).toBeDisabled();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();

      await expect.element(screen.getByRole('button', { name: ko.labels.confirm })).toBeEnabled();
    });

    it('keeps focus in the calendar when an outside day brings in its month', async () => {
      const screen = await renderPicker(
        <DatePicker presentation="popover" commitMode="confirm" defaultValue="2026-10-20" />,
      );
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      await focusOnce(trigger);
      await trigger.click();
      await expect.element(screen.getByRole('button', { name: dayLabel('2026-10-20') })).toHaveFocus();

      await screen.getByRole('button', { name: dayLabel('2026-09-30') }).click();

      await expect.element(screen.getByRole('button', { name: dayLabel('2026-09-30') })).toHaveFocus();
      await expect.element(screen.getByRole('dialog')).toBeVisible();
    });

    it('labels the footer in the locale given to the picker', async () => {
      const screen = await renderPicker(<DatePicker presentation="popover" commitMode="confirm" locale={en} />);

      await screen.getByRole('button', { name: en.labels.chooseDate }).click();

      await expect.element(screen.getByRole('button', { name: en.labels.confirm })).toBeVisible();
      await expect.element(screen.getByRole('button', { name: en.labels.cancel })).toBeVisible();
    });
  });

  describe('opening focus', () => {
    it('focuses the selected day', async () => {
      const screen = await renderPicker(<DatePicker presentation="popover" defaultValue="2026-10-20" />);
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      await focusOnce(trigger);

      await trigger.click();

      await expect.element(screen.getByRole('button', { name: dayLabel('2026-10-20') })).toHaveFocus();
    });

    it('focuses today when nothing is selected', async () => {
      const screen = await renderPicker(<DatePicker presentation="popover" />);
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      await focusOnce(trigger);

      await trigger.click();

      await expect.element(screen.getByRole('button', { name: dayLabel(FIXED_TODAY) })).toHaveFocus();
    });
  });

  describe('presentation', () => {
    it('opens as a sheet on a coarse narrow screen by default', async () => {
      const matchMedia = stubCoarseNarrowScreen();
      try {
        const screen = await renderPicker(<DatePicker />);

        await screen.getByRole('button', { name: ko.labels.chooseDate }).click();

        await expect.element(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
      } finally {
        matchMedia.mockRestore();
      }
    });

    it('opens as a sheet when asked and points the trigger at it', async () => {
      const screen = await renderPicker(<DatePicker presentation="sheet" />);
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      // Constraint: 시트가 열리면 형제가 inert라 역할로 다시 찾을 수 없으므로 요소를 미리 잡아 둠
      const triggerElement = trigger.element();

      await trigger.click();

      const dialog = screen.getByRole('dialog');
      await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
      expect(triggerElement.getAttribute('aria-controls')).toBe(dialog.element().id);
      await userEvent.keyboard('{Escape}');
      await expect.element(dialog).not.toBeInTheDocument();
      await expect.element(trigger).not.toHaveAttribute('aria-controls');
    });

    it('closes the sheet from its close button and returns focus to the trigger', async () => {
      const screen = await renderPicker(<DatePicker presentation="sheet" />);
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      await focusOnce(trigger);

      await trigger.click();
      await screen.getByRole('button', { name: ko.labels.close }).click();

      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(trigger).toHaveFocus();
    });

    it('leaves the close button to the confirm footer in confirm mode', async () => {
      const screen = await renderPicker(<DatePicker presentation="sheet" commitMode="confirm" />);

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();

      await expect.element(screen.getByRole('button', { name: ko.labels.cancel })).toBeVisible();
      await expect.element(screen.getByRole('button', { name: ko.labels.close })).not.toBeInTheDocument();
    });

    it.each([
      ['disabled', 'popover', { disabled: true }],
      ['read-only', 'popover', { readOnly: true }],
      ['disabled', 'sheet', { disabled: true }],
    ] as const)('cannot be opened while %s as a %s', async (_, presentation, stateProps) => {
      const screen = await renderPicker(<DatePicker presentation={presentation} {...stateProps} />);

      await expect.element(screen.getByRole('button', { name: ko.labels.chooseDate })).toBeDisabled();
    });
  });

  describe('field', () => {
    it('writes the value with the given separator', async () => {
      const screen = await renderPicker(
        <DatePicker presentation="popover" aria-label={CHIP_PLACEHOLDER} defaultValue="2026-10-20" separator="-" />,
      );

      await expect.element(screen.getByRole('group', { name: CHIP_PLACEHOLDER })).toHaveTextContent('2026-10-20');
    });

    it('tells two pickers apart by the labels they are given', async () => {
      const screen = await renderPicker(
        <>
          <DatePicker presentation="popover" aria-label="시작일" />
          <DatePicker presentation="popover" aria-label="종료일" />
        </>,
      );

      await expect.element(screen.getByRole('group', { name: '시작일' })).toBeVisible();
      await expect.element(screen.getByRole('group', { name: '종료일' })).toBeVisible();
      await screen.getByRole('button', { name: ko.labels.chooseDate }).last().click();
      await expect.element(screen.getByRole('dialog', { name: '종료일' })).toBeVisible();
    });

    it('reports leaving the field once', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <>
          <DatePicker presentation="popover" onBlur={onBlur} />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </>,
      );

      await clickToFocus(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await clickToFocus(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await focusDirectly(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });

    it('reports an unreadable value once, not again when the calendar opens', async () => {
      const onInvalidValue = vi.fn();
      const screen = await renderPicker(
        <DatePicker presentation="popover" value="2026-02-30" onInvalidValue={onInvalidValue} />,
      );
      await expect.poll(() => onInvalidValue.mock.calls.length).toBe(1);

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.element(screen.getByRole('grid')).toBeVisible();
      await settleEffects();

      expect(onInvalidValue.mock.calls).toEqual([['2026-02-30', 'invalid-date']]);
    });

    it('focuses the first segment through the ref', async () => {
      const ref = createRef<{ focus(): void }>();
      const screen = await renderPicker(<DatePicker presentation="popover" ref={ref} />);

      ref.current?.focus();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
    });

    it('marks the picker invalid when the value breaks a limit', async () => {
      const screen = await renderPicker(
        <>
          <DatePicker presentation="popover" defaultValue="2026-10-20" max="2026-10-10" />
          <DatePicker presentation="popover" defaultValue="2026-10-05" max="2026-10-10" />
        </>,
      );
      const [outOfRange, withinRange] = Array.from(
        screen.container.querySelectorAll<HTMLElement>('[data-lsp-part="date-picker"]'),
      );

      expect(outOfRange?.hasAttribute('data-invalid')).toBe(true);
      expect(withinRange?.hasAttribute('data-invalid')).toBe(false);
    });
  });

  describe('app trigger', () => {
    it('renders an app trigger with the formatted value', async () => {
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          defaultValue="2026-10-20"
          separator="-"
          renderTrigger={({ displayValue, triggerProps }) => (
            <button {...triggerProps} type="button">
              {`설치일 ${displayValue}`}
            </button>
          )}
        />,
      );

      await expect.element(screen.getByRole('button', { name: '설치일 2026-10-20' })).toBeVisible();
    });

    it('names the calendar of a lunar value for the app trigger', async () => {
      const screen = await render(
        <KoreanProvider hasLunar>
          <DatePicker defaultValue="1990-05-05[u-ca=dangi]" renderTrigger={renderChipTrigger} />
        </KoreanProvider>,
      );

      await expect.element(screen.getByTestId('chip')).toHaveTextContent('음력 1990. 04. 11');
    });

    it('anchors the popover to the app trigger and tells it the open state', async () => {
      const screen = await renderPicker(
        <div style={{ paddingBlockStart: 30, paddingInlineStart: 40 }}>
          <DatePicker
            presentation="popover"
            placeholder={CHIP_PLACEHOLDER}
            renderTrigger={({ displayValue, isOpen, placeholder, triggerProps }) => (
              <button {...triggerProps} type="button" data-testid="chip">
                {`${displayValue || placeholder}${isOpen ? ' (열림)' : ''}`}
              </button>
            )}
          />
        </div>,
      );
      const chip = screen.getByTestId('chip');

      await chip.click();

      const dialog = screen.getByRole('dialog');
      await expect.element(chip).toHaveTextContent(`${CHIP_PLACEHOLDER} (열림)`);
      await expect.element(chip).toHaveAttribute('aria-expanded', 'true');
      const chipRect = chip.element().getBoundingClientRect();
      await expect
        .poll(() => Math.round(dialog.element().getBoundingClientRect().left))
        .toBe(Math.round(chipRect.left));
      await expect
        .poll(() => Math.round(dialog.element().getBoundingClientRect().top))
        .toBe(Math.round(chipRect.bottom + POPOVER_OFFSET_PIXELS));
    });

    it('forwards the labels and id to the app trigger', async () => {
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          id="installed-on"
          aria-label="설치일 고르기"
          aria-describedby="installed-on-hint"
          renderTrigger={renderChipTrigger}
        />,
      );

      const chip = screen.getByRole('button', { name: '설치일 고르기' });
      await expect.element(chip).toHaveAttribute('id', 'installed-on');
      await expect.element(chip).toHaveAttribute('aria-describedby', 'installed-on-hint');
    });

    it('focuses the app trigger through the ref', async () => {
      const ref = createRef<{ focus(): void }>();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          placeholder={CHIP_PLACEHOLDER}
          ref={ref}
          renderTrigger={renderChipTrigger}
        />,
      );
      const chip = screen.getByRole('button', { name: CHIP_PLACEHOLDER });
      await focusOnce(chip);
      const chipElement = chip.element();
      if (chipElement instanceof HTMLElement) chipElement.blur();
      await expect.element(chip).not.toHaveFocus();

      ref.current?.focus();

      await expect.element(chip).toHaveFocus();
    });

    it('reports an unreadable value once, not again on opening or on a new inline callback', async () => {
      const onInvalidValue = vi.fn();
      // Goal: 앱이 렌더마다 새 인라인 콜백을 넘겨도 같은 값은 다시 알리지 않는지 봄
      const renderWithInlineCallback = () => (
        <KoreanProvider>
          <DatePicker
            presentation="popover"
            placeholder={CHIP_PLACEHOLDER}
            value="2026-02-30"
            onInvalidValue={(input, reason) => onInvalidValue(input, reason)}
            renderTrigger={renderChipTrigger}
          />
        </KoreanProvider>
      );
      const screen = await render(renderWithInlineCallback());
      await expect.poll(() => onInvalidValue.mock.calls.length).toBe(1);

      await screen.getByRole('button', { name: CHIP_PLACEHOLDER }).click();
      await expect.element(screen.getByRole('grid')).toBeVisible();
      await screen.rerender(renderWithInlineCallback());
      await settleEffects();

      expect(onInvalidValue.mock.calls).toEqual([['2026-02-30', 'invalid-date']]);
    });

    it('reports leaving the closed trigger but not moving into the popover', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <>
          <DatePicker
            presentation="popover"
            placeholder={CHIP_PLACEHOLDER}
            onBlur={onBlur}
            renderTrigger={renderChipTrigger}
          />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </>,
      );
      const chip = screen.getByRole('button', { name: CHIP_PLACEHOLDER });
      await focusOnce(chip);

      await chip.click();
      await expect.element(screen.getByRole('button', { name: dayLabel(FIXED_TODAY) })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      await expect.element(chip).toHaveFocus();
      await settleEffects();
      expect(onBlur).not.toHaveBeenCalled();

      await focusDirectly(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));
      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });

    it('reports a real leave after a press that was cancelled', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <>
          <DatePicker
            presentation="popover"
            placeholder={CHIP_PLACEHOLDER}
            onBlur={onBlur}
            renderTrigger={renderChipTrigger}
          />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </>,
      );
      const chip = screen.getByRole('button', { name: CHIP_PLACEHOLDER });
      await focusOnce(chip);

      chip.element().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      chip.element().dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
      await focusDirectly(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });

    it('reports a real leave after a press released outside the trigger', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <>
          <DatePicker
            presentation="popover"
            placeholder={CHIP_PLACEHOLDER}
            onBlur={onBlur}
            renderTrigger={renderChipTrigger}
          />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </>,
      );
      const chip = screen.getByRole('button', { name: CHIP_PLACEHOLDER });
      await focusOnce(chip);

      dispatchPointer(chip.element(), 'pointerdown');
      dispatchPointer(document, 'pointerup');
      await focusDirectly(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });

    it('keeps a read-only app trigger focusable through the ref without opening the calendar', async () => {
      const ref = createRef<{ focus(): void }>();
      const onOpenChange = vi.fn();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          placeholder={CHIP_PLACEHOLDER}
          readOnly
          ref={ref}
          onOpenChange={onOpenChange}
          renderTrigger={renderChipTrigger}
        />,
      );
      const chip = screen.getByRole('button', { name: CHIP_PLACEHOLDER });
      await expect.element(chip).toHaveAttribute('aria-disabled', 'true');

      ref.current?.focus();
      await expect.element(chip).toHaveFocus();
      await chip.click({ force: true });
      await settleEffects();

      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it.each([
      ['field', undefined],
      ['app trigger', renderChipTrigger],
    ] as const)('parses an unreadable default value silently with the %s', async (_, renderTrigger) => {
      const onInvalidValue = vi.fn();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          placeholder={CHIP_PLACEHOLDER}
          defaultValue="2026-02-30"
          onInvalidValue={onInvalidValue}
          renderTrigger={renderTrigger}
        />,
      );
      await expect.element(screen.getByRole('button').first()).toBeVisible();
      await settleEffects();

      expect(onInvalidValue).not.toHaveBeenCalled();
    });
  });

  describe('clear', () => {
    it.each([
      ['with a value', { defaultValue: '2026-10-20' }, true],
      ['while empty', {}, false],
      ['while disabled', { defaultValue: '2026-10-20', disabled: true }, false],
      ['while read-only', { defaultValue: '2026-10-20', readOnly: true }, false],
      ['when turned off', { defaultValue: '2026-10-20', isClearable: false }, false],
    ] as const)('shows the clear button %s', async (_, stateProps, isShown) => {
      const screen = await renderPicker(<DatePicker presentation="popover" {...stateProps} />);
      await expect.element(screen.getByRole('button', { name: ko.labels.chooseDate })).toBeInTheDocument();

      const clear = screen.getByRole('button', { name: ko.labels.clear });
      if (isShown) await expect.element(clear).toBeVisible();
      else await expect.element(clear).not.toBeInTheDocument();
    });

    it('empties the value once, returns focus to the first segment and leaves a required form invalid', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker
            presentation="popover"
            name={FIELD_NAME}
            required
            defaultValue="2026-10-20"
            onValueChange={onValueChange}
          />
        </form>,
      );
      const form = formElementOf(screen.getByRole('form', { name: FORM_LABEL }));
      expect(form.checkValidity()).toBe(true);

      await screen.getByRole('button', { name: ko.labels.clear }).click();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).not.toHaveTextContent('20');
      await expect.element(screen.getByRole('button', { name: ko.labels.clear })).not.toBeInTheDocument();
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([[null, VALID_DETAILS]]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
      expect(form.checkValidity()).toBe(false);
    });

    it('only reports the clear while controlled and returns focus to the app trigger', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <DatePicker
          presentation="popover"
          name={FIELD_NAME}
          value="2026-10-20"
          onValueChange={onValueChange}
          renderTrigger={renderChipTrigger}
        />,
      );

      await screen.getByRole('button', { name: ko.labels.clear }).click();

      await expect.element(screen.getByTestId('chip')).toHaveFocus();
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([[null, VALID_DETAILS]]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-20');
    });
  });

  describe('form', () => {
    it('submits the value through a single input while the calendar is open', async () => {
      const screen = await renderPicker(
        <form>
          <DatePicker presentation="popover" name={FIELD_NAME} defaultValue="2026-10-20" />
        </form>,
      );

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.element(screen.getByRole('dialog')).toBeVisible();

      expect(inputsNamed(FIELD_NAME).map((input) => input.value)).toEqual(['2026-10-20']);
    });

    it('belongs to the form it names and marks the field required', async () => {
      const screen = await renderPicker(
        <>
          <form id="outside-form" aria-label={FORM_LABEL} />
          <DatePicker presentation="popover" name={FIELD_NAME} form="outside-form" required />
        </>,
      );

      expect(hiddenInputNamed(FIELD_NAME).form).toBe(formElementOf(screen.getByRole('form', { name: FORM_LABEL })));
      expect(hiddenInputNamed(FIELD_NAME).required).toBe(true);
      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.year }))
        .toHaveAttribute('aria-required', 'true');
    });

    it.each([
      ['field', undefined, ko.labels.year, 'spinbutton'],
      ['app trigger', renderChipTrigger, CHIP_PLACEHOLDER, 'button'],
    ] as const)('hands validation focus to the %s', async (_, renderTrigger, focusTargetName, role) => {
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker
            presentation="popover"
            name={FIELD_NAME}
            placeholder={CHIP_PLACEHOLDER}
            required
            renderTrigger={renderTrigger}
          />
          <button type="button">{OUTSIDE_BUTTON_LABEL}</button>
        </form>,
      );
      await focusOnce(screen.getByRole('button', { name: OUTSIDE_BUTTON_LABEL }));

      // Constraint: Firefox는 창에 포커스가 없으면 .focus()의 focus 이벤트를 빠뜨릴 때가 있어, 브라우저가 검증 메시지용으로 보내는 focusin을 직접 발생시킴
      hiddenInputNamed(FIELD_NAME).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

      await expect.element(screen.getByRole(role, { name: focusTargetName })).toHaveFocus();
    });

    it('returns to the default value on form reset and reports it once', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker
            presentation="popover"
            name={FIELD_NAME}
            defaultValue="2026-10-01"
            onValueChange={onValueChange}
          />
        </form>,
      );
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('20');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('01');
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([
        ['2026-10-20', VALID_DETAILS],
        ['2026-10-01', VALID_DETAILS],
      ]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-01');
    });

    it('clears a half-typed date on form reset', async () => {
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker presentation="popover" name={FIELD_NAME} />
        </form>,
      );
      const year = screen.getByRole('spinbutton', { name: ko.labels.year });
      await clickToFocus(year);
      await userEvent.keyboard('2026');
      await expect.element(year).toHaveTextContent('2026');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).not.toHaveTextContent('2026');
    });

    it('keeps focus in the field across a form reset without reporting a leave', async () => {
      const onBlur = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker presentation="popover" name={FIELD_NAME} onBlur={onBlur} />
        </form>,
      );
      await clickToFocus(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('20');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
      await settleEffects();
      expect(onBlur).not.toHaveBeenCalled();
    });

    it('reports an emptied required value as valid on form reset', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker presentation="popover" name={FIELD_NAME} required onValueChange={onValueChange} />
        </form>,
      );
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();
      await expect.poll(() => onValueChange.mock.calls.length).toBe(1);

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.poll(() => onValueChange.mock.calls.at(-1)).toEqual([null, VALID_DETAILS]);
    });

    it('keeps an uncontrolled value as the same gregorian day when its calendar is removed', async () => {
      const onInvalidValue = vi.fn();
      const onValueChange = vi.fn();
      const pickerIn = (hasLunar: boolean) => (
        <KoreanProvider hasLunar={hasLunar}>
          <DatePicker
            presentation="popover"
            name={FIELD_NAME}
            defaultValue="2026-10-20[u-ca=dangi]"
            onInvalidValue={onInvalidValue}
            onValueChange={onValueChange}
          />
        </KoreanProvider>
      );
      const screen = await render(pickerIn(true));
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-20[u-ca=dangi]');

      await screen.rerender(pickerIn(false));

      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-20');
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('20');
      await settleEffects();
      expect(onInvalidValue).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('reports emptying on form reset when the default calendar was removed after the value moved to gregorian', async () => {
      const onValueChange = vi.fn();
      const pickerIn = (hasLunar: boolean) => (
        <KoreanProvider hasLunar={hasLunar}>
          <form aria-label={FORM_LABEL}>
            <DatePicker
              presentation="popover"
              name={FIELD_NAME}
              defaultValue="2026-10-20[u-ca=dangi]"
              onValueChange={onValueChange}
            />
          </form>
        </KoreanProvider>
      );
      const screen = await render(pickerIn(true));
      await screen.rerender(pickerIn(false));
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-20');

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();

      await expect.poll(() => onValueChange.mock.calls).toEqual([[null, VALID_DETAILS]]);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
    });

    it('ignores form reset while controlled', async () => {
      const onValueChange = vi.fn();
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker presentation="popover" name={FIELD_NAME} value="2026-10-20" onValueChange={onValueChange} />
        </form>,
      );

      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();
      await settleEffects();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('2026-10-20');
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.day })).toHaveTextContent('20');
    });

    it('submits through an app trigger and blocks submission while required and empty', async () => {
      const screen = await renderPicker(
        <form aria-label={FORM_LABEL}>
          <DatePicker
            presentation="popover"
            name={FIELD_NAME}
            placeholder={CHIP_PLACEHOLDER}
            required
            renderTrigger={renderChipTrigger}
          />
        </form>,
      );
      const form = formElementOf(screen.getByRole('form', { name: FORM_LABEL }));
      expect(form.checkValidity()).toBe(false);

      await screen.getByRole('button', { name: CHIP_PLACEHOLDER }).click();
      await screen.getByRole('button', { name: dayLabel('2026-10-20') }).click();

      await expect.poll(() => new FormData(form).get(FIELD_NAME)).toBe('2026-10-20');
      expect(form.checkValidity()).toBe(true);
    });
  });

  describe('opening near a birthday', () => {
    const openCalendar = async (props: DatePickerProps) => {
      const screen = await renderPicker(<DatePicker presentation="popover" name={FIELD_NAME} {...props} />);
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      return screen;
    };

    it('opens on the years around the initial date with its year focused', async () => {
      const screen = await openCalendar({ initialDate: '1990-01-01', initialView: 'years' });

      await expect.element(screen.getByRole('button', { name: '1990', exact: true })).toHaveFocus();
      await expect.element(screen.getByRole('button', { name: '1980', exact: true })).toBeVisible();
      await expect.element(screen.getByRole('button', { name: '1991', exact: true })).toBeVisible();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('');
    });

    it('takes a birthday in three presses: year, month, day', async () => {
      const onValueChange = vi.fn();
      const screen = await openCalendar({ initialDate: '1990-01-01', initialView: 'years', onValueChange });

      await screen.getByRole('button', { name: '1985', exact: true }).click();
      await screen.getByRole('button', { name: '5월', exact: true }).click();
      await screen.getByRole('button', { name: dayLabel('1985-05-17') }).click();

      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      expect(onValueChange.mock.calls).toEqual([['1985-05-17', VALID_DETAILS]]);
    });

    it('takes a birthday with the keyboard alone', async () => {
      const screen = await openCalendar({ initialDate: '1990-01-01', initialView: 'years' });
      await expect.element(screen.getByRole('button', { name: '1990', exact: true })).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}{Enter}');
      await expect.element(screen.getByRole('button', { name: '1월', exact: true })).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}{Enter}');
      await expect.element(screen.getByRole('button', { name: dayLabel('1991-02-01') })).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}{Enter}');

      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('1991-02-02');
    });

    it.each([
      ['the initial date', { initialDate: '1990-01-01' }, '1990-01-01'],
      ['the nearest allowed day', { initialDate: '1990-01-01', min: '2000-03-10' }, '2000-03-10'],
      ['today for an unreadable initial date', { initialDate: '1990-02-30' }, FIXED_TODAY],
    ] as const)('opens the day view on %s', async (_, props, focusedDay) => {
      const screen = await openCalendar(props);

      await expect.element(screen.getByRole('button', { name: dayLabel(focusedDay) })).toHaveFocus();
    });

    it('opens the day view on the value once there is one', async () => {
      const screen = await openCalendar({
        defaultValue: '2026-10-20',
        initialDate: '1990-01-01',
        initialView: 'years',
      });

      await expect.element(screen.getByRole('button', { name: dayLabel('2026-10-20') })).toHaveFocus();
    });
  });

  describe('solar and lunar buttons', () => {
    const FIELD_TOGGLE = 'date-field-calendar-toggle';
    const GRID_TOGGLE = 'calendar-toggle';
    const { dangi: LUNAR_NAME, gregory: SOLAR_NAME } = ko.calendarNames;
    const renderLunarPicker = (props: DatePickerProps = {}) =>
      render(
        <KoreanProvider hasLunar>
          <DatePicker presentation="popover" name={FIELD_NAME} {...props} />
        </KoreanProvider>,
      );

    it('types a lunar date right after pressing the lunar button, then its leap month', async () => {
      const onValueChange = vi.fn();
      const screen = await renderLunarPicker({ onValueChange });

      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'dangi'));
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
      await userEvent.keyboard('19900501');

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-24[u-ca=dangi]', VALID_DETAILS]]);
      await screen.getByRole('button', { name: ko.labels.leapMonth }).click();
      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1990-06-23[u-ca=dangi]');
      expect(onValueChange).toHaveBeenCalledTimes(2);
    });

    it('switches with the keyboard alone and keeps typing', async () => {
      const screen = await renderLunarPicker();
      const lunarButton = calendarButtonIn(FIELD_TOGGLE, 'dangi');
      lunarButton.focus();

      await userEvent.keyboard('{Enter}');
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toHaveFocus();
      await userEvent.keyboard('19900501');

      await expect.poll(() => hiddenInputNamed(FIELD_NAME).value).toBe('1990-05-24[u-ca=dangi]');
    });

    it('restates an entered day in the other calendar without moving the focus', async () => {
      const onValueChange = vi.fn();
      await renderLunarPicker({ defaultValue: '1990-05-24', onValueChange });
      const lunarButton = calendarButtonIn(FIELD_TOGGLE, 'dangi');

      // Constraint: Safari는 버튼을 눌러도 포커스를 주지 않으므로 키보드로 누름
      lunarButton.focus();
      await userEvent.keyboard('{Enter}');

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-24[u-ca=dangi]', VALID_DETAILS]]);
      expect(document.activeElement).toBe(lunarButton);
    });

    it('opens the grid in the calendar chosen on the field, over the default display calendar', async () => {
      const onDisplayCalendarChange = vi.fn();
      const screen = await renderLunarPicker({
        defaultDisplayCalendar: 'dangi',
        defaultValue: '1990-05-24[u-ca=dangi]',
        onDisplayCalendarChange,
      });

      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'gregory'));
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();

      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);
      expect(onDisplayCalendarChange.mock.calls).toEqual([['gregory']]);
    });

    it('moves an empty field along when the grid switches and keeps it after closing', async () => {
      const screen = await renderLunarPicker();
      const trigger = screen.getByRole('button', { name: ko.labels.chooseDate });
      await trigger.click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);

      await userEvent.click(calendarButtonIn(GRID_TOGGLE, 'dangi'));

      await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(LUNAR_NAME);
      await userEvent.keyboard('{Escape}');
      await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
      await trigger.click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(LUNAR_NAME);
    });

    it('follows the grid again after the field was switched back by hand', async () => {
      const screen = await renderLunarPicker();
      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'dangi'));
      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'gregory'));
      await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(SOLAR_NAME);

      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);
      await userEvent.click(calendarButtonIn(GRID_TOGGLE, 'dangi'));

      await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(LUNAR_NAME);
    });

    it('changes only the view when the grid switches while there is a value', async () => {
      const onValueChange = vi.fn();
      const screen = await renderLunarPicker({ defaultValue: '1990-05-24', onValueChange });
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);

      await userEvent.click(calendarButtonIn(GRID_TOGGLE, 'dangi'));

      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(LUNAR_NAME);
      await settleEffects();
      expect(pressedCalendarIn(FIELD_TOGGLE)).toBe(SOLAR_NAME);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('keeps the entered numbers on a field switch when asked, and still only changes the view from the grid', async () => {
      const onValueChange = vi.fn();
      const screen = await renderLunarPicker({
        calendarSwitch: 'keep-numbers',
        defaultValue: '1990-05-05',
        hint: <CounterpartDate />,
        onValueChange,
      });

      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'dangi'));
      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-28[u-ca=dangi]', VALID_DETAILS]]);
      await expect.element(screen.getByText('양력 1990년 5월 28일 월요일')).toBeInTheDocument();
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await userEvent.click(calendarButtonIn(GRID_TOGGLE, 'gregory'));
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);

      await settleEffects();
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('1990-05-28[u-ca=dangi]');
    });

    it('moves the field and the grid to the calendar written in a pasted text', async () => {
      const onDisplayCalendarChange = vi.fn();
      const onValueChange = vi.fn();
      const screen = await renderLunarPicker({ onDisplayCalendarChange, onValueChange });

      dispatchPaste(screen.getByRole('spinbutton', { name: ko.labels.year }).element(), '음력 1990. 5. 5');

      await expect.poll(() => onValueChange.mock.calls).toEqual([['1990-05-28[u-ca=dangi]', VALID_DETAILS]]);
      expect(pressedCalendarIn(FIELD_TOGGLE)).toBe(LUNAR_NAME);
      expect(onDisplayCalendarChange.mock.calls).toEqual([['dangi']]);
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(LUNAR_NAME);
    });

    it('takes a value the app supplies in the other calendar as it is while keeping numbers', async () => {
      const onValueChange = vi.fn();
      const pickerWith = (value: string) => (
        <KoreanProvider hasLunar>
          <DatePicker
            calendarSwitch="keep-numbers"
            name={FIELD_NAME}
            presentation="popover"
            value={value}
            onValueChange={onValueChange}
          />
        </KoreanProvider>
      );
      const screen = await render(pickerWith('1990-05-05'));

      await screen.rerender(pickerWith('1990-05-05[u-ca=dangi]'));

      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.month })).toHaveTextContent('04');
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('opens the grid in the calendar of a value the app supplies after a switch', async () => {
      const pickerWith = (value: string | null) => (
        <KoreanProvider hasLunar>
          <DatePicker presentation="popover" value={value} />
        </KoreanProvider>
      );
      const screen = await render(pickerWith(null));
      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'dangi'));

      await screen.rerender(pickerWith('1990-05-24'));

      await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(SOLAR_NAME);
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);
    });

    it.each([
      { defaultName: SOLAR_NAME, defaultValue: null, otherCalendar: 'dangi' },
      { defaultName: LUNAR_NAME, defaultValue: '1990-05-24[u-ca=dangi]', otherCalendar: 'gregory' },
    ] as const)(
      'returns the field and the grid to the calendar of the default $defaultValue on form reset',
      async ({ defaultName, defaultValue, otherCalendar }) => {
        const screen = await render(
          <KoreanProvider hasLunar>
            <form aria-label={FORM_LABEL}>
              <DatePicker presentation="popover" name={FIELD_NAME} defaultValue={defaultValue} />
            </form>
          </KoreanProvider>,
        );
        await userEvent.click(calendarButtonIn(FIELD_TOGGLE, otherCalendar));
        await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(ko.calendarNames[otherCalendar]);

        formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();
        await expect.poll(() => pressedCalendarIn(FIELD_TOGGLE)).toBe(defaultName);
        // Constraint: 값이 이미 기본값이어도 reset이 역법을 잃지 않아야 하므로 한 번 더 되돌림
        formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();
        await settleEffects();

        await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
        await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(defaultName);
      },
    );

    it('survives a form reset after the app removes the chosen calendar', async () => {
      const pickerIn = (hasLunar: boolean) => (
        <KoreanProvider hasLunar={hasLunar}>
          <form aria-label={FORM_LABEL}>
            <DatePicker presentation="popover" name={FIELD_NAME} />
          </form>
        </KoreanProvider>
      );
      const screen = await render(pickerIn(true));
      await userEvent.click(calendarButtonIn(FIELD_TOGGLE, 'dangi'));

      await screen.rerender(pickerIn(false));
      formElementOf(screen.getByRole('form', { name: FORM_LABEL })).reset();
      await settleEffects();

      expect(calendarButtonsIn(FIELD_TOGGLE)).toEqual([]);
      await expect.element(screen.getByRole('spinbutton', { name: ko.labels.year })).toBeInTheDocument();
    });

    it.each([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
    ])('ignores a press and says so to assistive technology while %s', async (_, props) => {
      const onValueChange = vi.fn();
      await renderLunarPicker({ defaultValue: '1990-05-24', onValueChange, ...props });
      const lunarButton = calendarButtonIn(FIELD_TOGGLE, 'dangi');
      expect(lunarButton.getAttribute('aria-disabled')).toBe('true');

      lunarButton.click();
      await settleEffects();

      expect(pressedCalendarIn(FIELD_TOGGLE)).toBe(SOLAR_NAME);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each([
      ['showsCalendarToggle is false', { showsCalendarToggle: false }],
      ['the app draws its own trigger', { renderTrigger: renderChipTrigger }],
    ])('draws no field buttons when %s', async (_, props) => {
      await renderLunarPicker(props);

      expect(calendarButtonsIn(FIELD_TOGGLE)).toEqual([]);
    });

    it('keeps a field without buttons in its calendar when the grid switches', async () => {
      const screen = await renderLunarPicker({ showsCalendarToggle: false });
      await screen.getByRole('button', { name: ko.labels.chooseDate }).click();
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(SOLAR_NAME);

      await userEvent.click(calendarButtonIn(GRID_TOGGLE, 'dangi'));
      await expect.poll(() => pressedCalendarIn(GRID_TOGGLE)).toBe(LUNAR_NAME);
      await settleEffects();

      expect(document.querySelector('[data-lsp-part="date-field"]')?.getAttribute('data-calendar')).toBe('gregory');
    });

    it('draws no buttons with a single calendar', async () => {
      await renderPicker(<DatePicker presentation="popover" />);

      expect(calendarButtonsIn(FIELD_TOGGLE)).toEqual([]);
    });

    it('has no axe violations', async () => {
      await renderLunarPicker({ 'aria-label': '생년월일' });

      await expectNoAxeViolations(document.body);
    });
  });

  describe('hint', () => {
    const HINT_SELECTOR = '[data-lsp-part="picker-hint"]';
    const hintText = (): string | null | undefined => document.querySelector(HINT_SELECTOR)?.textContent;
    const renderHinted = (props: DatePickerProps = {}) =>
      render(
        <KoreanProvider hasLunar>
          <DatePicker presentation="popover" aria-label={CHIP_PLACEHOLDER} hint={<CounterpartDate />} {...props} />
        </KoreanProvider>,
      );

    it('shows the day in the other calendar only once the typed date is complete', async () => {
      const screen = await renderHinted();
      expect(hintText()).toBe('');

      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('199005');
      await settleEffects();
      expect(hintText()).toBe('');
      await userEvent.keyboard('05');
      await expect.poll(hintText).toBe('음력 1990년 4월 11일 토요일');

      await userEvent.keyboard('{Backspace}');
      await expect.poll(hintText).toBe('');
    });

    it('shows the solar day after switching the field to lunar', async () => {
      await renderHinted({ defaultValue: '1990-05-05' });

      await userEvent.click(calendarButtonIn('date-field-calendar-toggle', 'dangi'));

      await expect.poll(hintText).toBe('양력 1990년 5월 5일 토요일');
    });

    it('describes the field together with the description the app gives', async () => {
      const screen = await renderHinted({ 'aria-describedby': 'app-help' });
      const hintId = document.querySelector(HINT_SELECTOR)?.id;

      expect(hintId).toBeTruthy();
      await expect
        .element(screen.getByRole('group', { name: CHIP_PLACEHOLDER }))
        .toHaveAttribute('aria-describedby', `app-help ${hintId}`);
    });

    it('describes the app trigger and follows its value', async () => {
      const screen = await renderHinted({ defaultValue: '1990-05-05[u-ca=dangi]', renderTrigger: renderChipTrigger });

      expect(hintText()).toBe('양력 1990년 5월 5일 토요일');
      await expect
        .element(screen.getByTestId('chip'))
        .toHaveAttribute('aria-describedby', document.querySelector(HINT_SELECTOR)?.id ?? 'missing');
    });

    it('tells the hint why a typed date is not a value and lets it put one in, reporting once', async () => {
      const onValueChange = vi.fn();
      const screen = await renderHinted({ hint: <DateSetter date="2026-02-28" />, name: FIELD_NAME, onValueChange });
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('20260230');
      await expect.element(screen.getByTestId('setter')).toHaveTextContent('null invalid-date');
      // Constraint: 일 칸의 첫 숫자(3)만으로도 값이 되어 치는 동안 알림이 오므로, 안내가 넣은 뒤의 알림만 셈
      onValueChange.mockClear();

      await userEvent.click(screen.getByTestId('setter').element());

      await expect.element(screen.getByTestId('setter')).toHaveTextContent('2026-02-28');
      await settleEffects();
      expect(hiddenInputNamed(FIELD_NAME).value).toBe('2026-02-28');
      expect(onValueChange.mock.calls).toEqual([['2026-02-28', VALID_DETAILS]]);
    });

    it('clears half-typed digits when the hint clears the date', async () => {
      const onValueChange = vi.fn();
      const screen = await renderHinted({ hint: <DateSetter date={null} />, onValueChange });
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('199005');
      await expect.element(screen.getByTestId('setter')).toHaveTextContent('null incomplete');

      await userEvent.click(screen.getByTestId('setter').element());

      await expect.element(screen.getByTestId('setter')).not.toHaveTextContent('incomplete');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('reports a date it cannot read to onInvalidValue and keeps the value', async () => {
      const onInvalidValue = vi.fn();
      const onValueChange = vi.fn();
      const screen = await renderHinted({
        defaultValue: '2026-02-28',
        hint: <DateSetter date="2026-02-30" />,
        onInvalidValue,
        onValueChange,
      });

      await userEvent.click(screen.getByTestId('setter').element());
      await settleEffects();

      expect(onInvalidValue.mock.calls).toEqual([['2026-02-30', 'invalid-date']]);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
    ])('ignores a date from the hint while %s', async (_, props) => {
      const onValueChange = vi.fn();
      const screen = await renderHinted({ hint: <DateSetter date="2026-02-28" />, onValueChange, ...props });

      await userEvent.click(screen.getByTestId('setter').element());
      await settleEffects();

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('adds nothing to the picker without a hint', async () => {
      const screen = await renderHinted({ hint: undefined });

      expect(document.querySelector(HINT_SELECTOR)).toBeNull();
      expect(document.querySelector('[data-hint]')).toBeNull();
      await expect
        .element(screen.getByRole('group', { name: CHIP_PLACEHOLDER }))
        .not.toHaveAttribute('aria-describedby');
    });

    it('has no axe violations', async () => {
      await renderHinted({ defaultValue: '1990-05-05[u-ca=dangi]' });

      await expectNoAxeViolations(document.body);
    });
  });

  it('has no axe violations while open', async () => {
    const screen = await render(
      <DatePicker presentation="popover" locale={en} today={FIXED_TODAY} defaultValue="2026-10-20" />,
    );

    await screen.getByRole('button', { name: en.labels.chooseDate }).click();
    await expect.element(screen.getByRole('grid')).toBeVisible();

    await expectNoAxeViolations(document.body);
  });
});
