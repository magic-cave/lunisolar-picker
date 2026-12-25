import { dangi } from '@lunisolar-picker/calendar/dangi';
import { en } from '@lunisolar-picker/core/locales/en';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { LunisolarProvider } from '../index';
import { clickNow } from '../testing/click-now';
import { calendarButtonIn } from '../testing/entry-calendar-button';
import { expectNoAxeViolations } from '../testing/expect-accessible';
import { focusDirectly } from '../testing/focus-directly';
import { KoreanProvider } from '../testing/korean-fixture';
import { endsWith, openSheet, renderChipTrigger } from '../testing/picker-fixture';
import { settleEffects } from '../testing/settle-effects';
import {
  CounterpartDate,
  DatePicker,
  type DatePickerProps,
  LeapMonthChoice,
  WheelDatePicker,
  type WheelDatePickerProps,
} from './index';

const LEAP_OPTION = '윤5월 1일 · 양력 6월 23일';
const LEAP_VALUE = '1990-06-23[u-ca=dangi]';
const QUESTION = '1990년에는 윤5월도 있어요.';
const REGULAR_OPTION = '평달 5월 1일 · 양력 5월 24일';
const REGULAR_VALUE = '1990-05-24[u-ca=dangi]';
const VALID_DETAILS = { validity: { isValid: true, reasons: [] } };

const choice = (): Element => {
  const element = document.querySelector('[data-lsp-part="leap-month-choice"]');
  if (!element) throw new Error('the picker shows no leap month choice');
  return element;
};
const optionButtons = (): HTMLButtonElement[] => Array.from(choice().querySelectorAll('button'));
const optionLabels = (): (string | null)[] => optionButtons().map((button) => button.textContent);
const optionNamed = (label: string): HTMLButtonElement => {
  const button = optionButtons().find(({ textContent }) => textContent === label);
  if (!button) throw new Error(`no option "${label}"`);
  return button;
};
const pressedOption = (): string | null | undefined =>
  optionButtons().find((button) => button.getAttribute('aria-pressed') === 'true')?.textContent;

const renderField = (props: DatePickerProps = {}) =>
  render(
    <KoreanProvider hasLunar>
      <DatePicker presentation="popover" aria-label="생년월일" hint={<LeapMonthChoice />} {...props} />
    </KoreanProvider>,
  );

const renderWheel = (props: WheelDatePickerProps = {}) =>
  render(
    <KoreanProvider hasLunar>
      <WheelDatePicker hint={<LeapMonthChoice />} {...props} />
    </KoreanProvider>,
  );

const openWheelSheet = async (screen: Awaited<ReturnType<typeof renderWheel>>): Promise<void> =>
  openSheet({
    initialFocus: screen.getByRole('spinbutton', { name: ko.labels.year }),
    trigger: screen.getByRole('button', { name: endsWith(ko.labels.chooseDate) }),
  });

describe('LeapMonthChoice', () => {
  describe('in a date field', () => {
    it('asks once a typed lunar date falls in a month that also has a leap month', async () => {
      const onValueChange = vi.fn();
      const screen = await renderField({ onValueChange });
      await userEvent.click(calendarButtonIn('date-field-calendar-toggle', 'dangi'));
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.year }));
      await userEvent.keyboard('199005');
      await settleEffects();
      expect(choice().textContent).toBe('');

      await userEvent.keyboard('01');

      await expect.poll(optionLabels).toEqual([REGULAR_OPTION, LEAP_OPTION]);
      expect(choice().textContent).toContain(QUESTION);
      expect(pressedOption()).toBe(REGULAR_OPTION);
      onValueChange.mockClear();

      await userEvent.click(optionNamed(LEAP_OPTION));

      await expect.poll(pressedOption).toBe(LEAP_OPTION);
      await userEvent.click(optionNamed(REGULAR_OPTION));
      await expect.poll(pressedOption).toBe(REGULAR_OPTION);
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([
        [LEAP_VALUE, VALID_DETAILS],
        [REGULAR_VALUE, VALID_DETAILS],
      ]);
    });

    it.each<[string, DatePickerProps]>([
      ['the field is empty', {}],
      ['the date is solar', { defaultValue: '1990-05-24' }],
      ['the lunar month has no leap month', { defaultValue: '1990-05-05[u-ca=dangi]' }],
      ['only the regular month has the day', { defaultValue: '1990-06-22[u-ca=dangi]' }],
      ['the leap month is after max', { defaultValue: REGULAR_VALUE, max: '1990-06-22' }],
      ['the regular month is before min', { defaultValue: LEAP_VALUE, min: '1990-05-25' }],
      [
        'the day in the leap month is blocked',
        { defaultValue: REGULAR_VALUE, isDateDisabled: (date) => date.startsWith('1990-06-23') },
      ],
      ['the field is disabled', { defaultValue: REGULAR_VALUE, disabled: true }],
      ['the field is read-only', { defaultValue: REGULAR_VALUE, readOnly: true }],
    ])('asks nothing when %s', async (_, props) => {
      await renderField(props);

      expect(choice().textContent).toBe('');
      expect(optionButtons()).toEqual([]);
    });

    it('asks under an app trigger', async () => {
      await renderField({ defaultValue: REGULAR_VALUE, renderTrigger: renderChipTrigger });

      expect(optionLabels()).toEqual([REGULAR_OPTION, LEAP_OPTION]);
    });

    it('asks nothing under an app trigger when the leap month is after max', async () => {
      await renderField({ defaultValue: REGULAR_VALUE, max: '1990-06-22', renderTrigger: renderChipTrigger });

      expect(optionLabels()).toEqual([]);
    });

    it('sits next to the counterpart date, which follows the choice', async () => {
      await renderField({
        defaultValue: REGULAR_VALUE,
        hint: (
          <>
            <CounterpartDate />
            <LeapMonthChoice />
          </>
        ),
      });

      await userEvent.click(optionNamed(LEAP_OPTION));

      await expect
        .poll(() => document.querySelector('[data-lsp-part="counterpart-date"]')?.textContent)
        .toBe('양력 1990년 6월 23일 토요일');
    });

    it('has no axe violations while it asks', async () => {
      await renderField({ defaultValue: REGULAR_VALUE });

      await expectNoAxeViolations(document.body);
    });
  });

  describe('in a wheel', () => {
    it('turns the wheel of a sheet and saves only on confirm', async () => {
      const onValueChange = vi.fn();
      const screen = await renderWheel({ defaultValue: REGULAR_VALUE, onValueChange, presentation: 'sheet' });
      await openWheelSheet(screen);

      clickNow(optionNamed(LEAP_OPTION));

      await expect
        .element(screen.getByRole('spinbutton', { name: ko.labels.month }))
        .toHaveAttribute('aria-valuetext', '윤5월');
      expect(pressedOption()).toBe(LEAP_OPTION);
      await settleEffects();
      expect(onValueChange).not.toHaveBeenCalled();
      clickNow(screen.getByRole('button', { name: ko.labels.confirm }).element());
      expect(onValueChange.mock.calls).toEqual([[LEAP_VALUE, VALID_DETAILS]]);
    });

    it.each<[string, WheelDatePickerProps]>([
      ['no day is chosen yet', { defaultEntryCalendar: 'dangi', initialDate: REGULAR_VALUE }],
      ['the leap month is after max', { defaultValue: REGULAR_VALUE, max: '1990-06-22' }],
    ])('asks nothing under an inline wheel when %s', async (_, props) => {
      await renderWheel(props);

      expect(choice().textContent).toBe('');
    });

    it('keeps its place above the confirm button of a sheet while there is nothing to ask', async () => {
      const screen = await renderWheel({ defaultValue: '1990-05-05[u-ca=dangi]', presentation: 'sheet' });

      await openWheelSheet(screen);

      expect(choice().textContent).toBe('');
      expect(choice().parentElement?.nextElementSibling?.getAttribute('data-lsp-part')).toBe('picker-footer');
    });

    it('announces the question once, not for every day of the month', async () => {
      const screen = await renderWheel({ defaultValue: '1990-04-25[u-ca=dangi]' });
      const announced: (string | null)[] = [];
      const liveLine = choice().querySelector('[aria-live="polite"]');
      if (!liveLine) throw new Error('the choice has no live line');
      const observer = new MutationObserver(() => announced.push(liveLine.textContent));
      observer.observe(liveLine, { characterData: true, childList: true, subtree: true });
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.month }));

      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(pressedOption).toBe(REGULAR_OPTION);
      await focusDirectly(screen.getByRole('spinbutton', { name: ko.labels.day }));
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(pressedOption).toBe('평달 5월 2일 · 양력 5월 25일');
      observer.disconnect();

      expect(announced).toEqual([QUESTION]);
    });
  });

  describe('texts', () => {
    it('uses English for a locale the app defined, with the month names of that locale', async () => {
      const locale = { ...en, id: 'fr', months: { ...en.months, short: en.months.short.map((name) => `${name}.`) } };
      await render(
        <LunisolarProvider locale={locale} calendars={[dangi]}>
          <DatePicker presentation="popover" defaultValue={REGULAR_VALUE} hint={<LeapMonthChoice />} />
        </LunisolarProvider>,
      );

      expect(optionLabels()).toEqual(['Month 5 Day 1 · Solar May. 24', 'Leap 5 Day 1 · Solar Jun. 23']);
    });

    it('takes a text from the app and keeps the rest', async () => {
      const formatQuestion = ({ month }: { readonly month: number }): string => `${month}월은 두 번이에요.`;
      await renderField({ defaultValue: REGULAR_VALUE, hint: <LeapMonthChoice texts={{ formatQuestion }} /> });

      expect(choice().textContent).toContain('5월은 두 번이에요.');
      expect(optionLabels()).toEqual([REGULAR_OPTION, LEAP_OPTION]);
    });

    it('keeps the locale text when the app passes undefined for it', async () => {
      const texts = { formatOption: undefined, formatQuestion: undefined };
      await renderField({ defaultValue: REGULAR_VALUE, hint: <LeapMonthChoice texts={texts} /> });

      expect(choice().textContent).toContain(QUESTION);
      expect(optionLabels()).toEqual([REGULAR_OPTION, LEAP_OPTION]);
    });
  });

  it('tells the developer where it works when used outside a hint', () => {
    expect(() => renderToString(<LeapMonthChoice />)).toThrow(/inside the hint of DatePicker or WheelDatePicker/);
  });
});
