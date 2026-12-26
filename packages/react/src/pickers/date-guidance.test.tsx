import { dangi } from '@lunisolar-picker/calendar/dangi';
import { en } from '@lunisolar-picker/core/locales/en';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { LunisolarProvider } from '../index';
import { dispatchPaste } from '../testing/dispatch-paste';
import { expectNoAxeViolations } from '../testing/expect-accessible';
import { focusDirectly } from '../testing/focus-directly';
import { KoreanProvider } from '../testing/korean-fixture';
import { endsWith, openSheet, renderChipTrigger } from '../testing/picker-fixture';
import { settleEffects } from '../testing/settle-effects';
import { DateGuidance, DatePicker, type DatePickerProps, WheelDatePicker, type WheelDatePickerProps } from './index';

const FIELD_LABEL = '생년월일';
const LEAP_MONTH_2024 = '음력 2024년 윤2월 15일';
const NO_LEAP_MONTH = '2024년에는 윤2월이 없어요.';
const OUTSIDE = '밖';
const SHORT_MONTH_1991 = '음력 1991년 7월 30일';
const VALID_DETAILS = { validity: { isValid: true, reasons: [] } };

type Screen = Awaited<ReturnType<typeof render>>;

const guidance = (): Element => {
  const element = document.querySelector('[data-lsp-part="date-guidance"]');
  if (!element) throw new Error('the picker shows no date guidance');
  return element;
};
const message = (): string | null | undefined => guidance().querySelector('[aria-live="polite"]')?.textContent;
const fixButton = (): HTMLButtonElement | null => guidance().querySelector('button');
const pressFix = async (): Promise<void> => {
  const button = fixButton();
  if (!button) throw new Error('the guidance offers no fix');
  await userEvent.click(button);
};

const renderField = (props: DatePickerProps = {}) =>
  render(
    <KoreanProvider hasLunar>
      <DatePicker presentation="popover" aria-label={FIELD_LABEL} hint={<DateGuidance />} {...props} />
      <button type="button">{OUTSIDE}</button>
    </KoreanProvider>,
  );

const renderWheel = (props: WheelDatePickerProps = {}) =>
  render(
    <KoreanProvider hasLunar>
      <WheelDatePicker hint={<DateGuidance />} {...props} />
    </KoreanProvider>,
  );

const segment = (screen: Screen, name: string) => screen.getByRole('spinbutton', { name });
const leaveField = (screen: Screen): Promise<void> => focusDirectly(screen.getByRole('button', { name: OUTSIDE }));
const pasteAndLeave = async (screen: Screen, text: string): Promise<void> => {
  const year = segment(screen, ko.labels.year);
  await focusDirectly(year);
  dispatchPaste(year.element(), text);
  await settleEffects();
  await leaveField(screen);
};

describe('DateGuidance', () => {
  describe('in a date field', () => {
    it.each([
      ['a leap month the year lacks', LEAP_MONTH_2024, NO_LEAP_MONTH, '평달 2월로 바꾸기', '2024-03-24[u-ca=dangi]'],
      [
        'day 30 of a 29-day lunar month',
        SHORT_MONTH_1991,
        '음력 1991년 7월은 29일까지예요.',
        '29일로 바꾸기',
        '1991-09-07[u-ca=dangi]',
      ],
      [
        'a missing leap month whose regular month is shorter',
        '음력 1991년 윤7월 30일',
        '1991년에는 윤7월이 없어요.',
        '평달 7월 29일로 바꾸기',
        '1991-09-07[u-ca=dangi]',
      ],
      ['solar 30 February', '2026-02-30', '2026년 2월은 28일까지예요.', '28일로 바꾸기', '2026-02-28'],
    ])('explains %s and puts in the nearest day when pressed', async (_, text, reason, fix, fixed) => {
      const onValueChange = vi.fn();
      const screen = await renderField({ onValueChange });

      await pasteAndLeave(screen, text);

      await expect.poll(message).toBe(reason);
      expect(fixButton()?.textContent).toBe(fix);
      expect(guidance().hasAttribute('data-invalid')).toBe(true);
      expect(onValueChange).not.toHaveBeenCalled();
      await pressFix();
      await expect.poll(message).toBe('');
      expect(fixButton()).toBeNull();
      await expect.element(segment(screen, ko.labels.year)).toHaveFocus();
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([[fixed, VALID_DETAILS]]);
    });

    it.each<[string, string, string, DatePickerProps]>([
      ['before min', '2026-10-13', '2026년 10월 14일부터 고를 수 있어요.', { min: '2026-10-14' }],
      ['after max', '2026-10-15', '2026년 10월 14일까지 고를 수 있어요.', { max: '2026-10-14' }],
      ['after max in lunar', '음력 2026-09-06', '음력 2026년 9월 4일까지 고를 수 있어요.', { max: '2026-10-14' }],
      ['disabled', '2026-10-15', ko.labels.validation['disabled-date'], { isDateDisabled: () => true }],
      [
        'outside the lunar table',
        '음력 2060-01-01',
        '음력 1900년 1월 1일부터 음력 2050년 11월 30일까지 고를 수 있어요.',
        {},
      ],
      ['not a date', '2026-13-01', ko.labels.validation['invalid-date'], {}],
    ])('says why a date %s cannot be chosen and offers no fix', async (_, text, reason, props) => {
      const screen = await renderField(props);

      await pasteAndLeave(screen, text);

      await expect.poll(message).toBe(reason);
      expect(fixButton()).toBeNull();
    });

    it('offers no fix when the nearest day cannot be chosen', async () => {
      const screen = await renderField({ min: '2024-04-01' });

      await pasteAndLeave(screen, LEAP_MONTH_2024);

      await expect.poll(message).toBe(NO_LEAP_MONTH);
      expect(fixButton()).toBeNull();
    });

    it('does not read a pasted date of a calendar the app has not enabled', async () => {
      const screen = await render(
        <KoreanProvider>
          <DatePicker presentation="popover" aria-label={FIELD_LABEL} hint={<DateGuidance />} />
          <button type="button">{OUTSIDE}</button>
        </KoreanProvider>,
      );

      await pasteAndLeave(screen, '음력 2026년 2월 30일');

      await expect.poll(message).toBe(ko.labels.validation['invalid-date']);
      expect(fixButton()).toBeNull();
    });

    it('does not offer the regular month for a leap month pasted into a solar field', async () => {
      const screen = await renderField();

      await pasteAndLeave(screen, '1990년 윤5월 1일');

      await expect.poll(message).toBe(ko.labels.validation['invalid-date']);
      expect(fixButton()).toBeNull();
    });

    it('stays quiet while a date is typed, half typed or empty', async () => {
      const screen = await renderField();
      expect(message()).toBe('');
      await focusDirectly(segment(screen, ko.labels.year));

      await userEvent.keyboard('202602');
      await leaveField(screen);
      await settleEffects();
      expect(message()).toBe('');

      await focusDirectly(segment(screen, ko.labels.day));
      await userEvent.keyboard('30');
      await settleEffects();
      expect(message()).toBe('');

      await leaveField(screen);
      await expect.poll(message).toBe('2026년 2월은 28일까지예요.');
    });

    it('speaks up when the user leaves through the leap month toggle', async () => {
      const screen = await renderField();
      const year = segment(screen, ko.labels.year);
      await focusDirectly(year);
      dispatchPaste(year.element(), '음력 1990년 5월 30일');
      await settleEffects();
      const leapToggle = screen.getByRole('button', { name: ko.labels.leapMonth });
      await focusDirectly(leapToggle);
      await userEvent.keyboard('{Enter}');
      await settleEffects();
      expect(message()).toBe('');

      await leaveField(screen);

      await expect.poll(message).toBe('음력 1990년 윤5월은 29일까지예요.');
      expect(fixButton()?.textContent).toBe('29일로 바꾸기');
    });

    it('stays readable when the user comes back, until the numbers change', async () => {
      const screen = await renderField();
      await pasteAndLeave(screen, '2026-02-30');
      await expect.poll(message).toBe('2026년 2월은 28일까지예요.');

      await focusDirectly(segment(screen, ko.labels.day));
      await settleEffects();
      expect(message()).toBe('2026년 2월은 28일까지예요.');

      await userEvent.keyboard('29');
      await settleEffects();
      expect(message()).toBe('');
      await userEvent.keyboard('{Backspace}');
      await userEvent.keyboard('28');
      await leaveField(screen);
      await settleEffects();
      expect(message()).toBe('');
    });

    it('announces the reason once', async () => {
      const screen = await renderField();
      const announced: (string | null | undefined)[] = [];
      const observer = new MutationObserver(() => announced.push(message()));
      observer.observe(guidance(), { characterData: true, childList: true, subtree: true });

      await pasteAndLeave(screen, LEAP_MONTH_2024);
      await expect.poll(message).toBe(NO_LEAP_MONTH);
      await settleEffects();
      observer.disconnect();

      expect(announced).toEqual([NO_LEAP_MONTH]);
    });

    it('is part of the description of the field, after the one of the app', async () => {
      const screen = await renderField({ 'aria-describedby': 'app-help' });
      await pasteAndLeave(screen, LEAP_MONTH_2024);

      const describedBy = screen.getByRole('group', { name: FIELD_LABEL }).element().getAttribute('aria-describedby');
      const [appHelp, hintId] = describedBy?.split(' ') ?? [];

      expect(appHelp).toBe('app-help');
      await expect
        .poll(() => document.getElementById(hintId ?? '')?.contains(guidance()) && message())
        .toBe(NO_LEAP_MONTH);
    });

    it('fixes the date of an app that keeps its last valid date', async () => {
      const onValueChange = vi.fn();
      const StubbornForm = () => {
        const [value, setValue] = useState<string | null>('2026-02-28');
        return (
          <DatePicker
            presentation="popover"
            hint={<DateGuidance />}
            value={value}
            onValueChange={(next) => {
              onValueChange(next);
              if (next !== null) setValue(next);
            }}
          />
        );
      };
      const screen = await render(
        <KoreanProvider>
          <StubbornForm />
          <button type="button">{OUTSIDE}</button>
        </KoreanProvider>,
      );
      await pasteAndLeave(screen, '2026-02-30');
      await expect.poll(() => fixButton()?.textContent).toBe('28일로 바꾸기');
      onValueChange.mockClear();

      await pressFix();

      await expect.poll(message).toBe('');
      await expect.element(segment(screen, ko.labels.day)).toHaveAttribute('aria-valuetext', '28');
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([['2026-02-28']]);
    });

    it.each<[string, DatePickerProps]>([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
    ])('explains without a fix once the field is %s', async (_, props) => {
      const Form = () => {
        const [isLocked, setLocked] = useState(false);
        return (
          <KoreanProvider hasLunar>
            <DatePicker presentation="popover" hint={<DateGuidance />} {...(isLocked ? props : {})} />
            <button type="button" onClick={() => setLocked(true)}>
              {OUTSIDE}
            </button>
          </KoreanProvider>
        );
      };
      const screen = await render(<Form />);
      await pasteAndLeave(screen, LEAP_MONTH_2024);
      await expect.poll(() => fixButton()?.textContent).toBe('평달 2월로 바꾸기');

      await userEvent.click(screen.getByRole('button', { name: OUTSIDE }).element());

      await expect.poll(fixButton).toBeNull();
      expect(message()).toBe(NO_LEAP_MONTH);
    });

    it('explains a value out of range under an app trigger', async () => {
      await renderField({ defaultValue: '2026-10-15', max: '2026-10-14', renderTrigger: renderChipTrigger });

      expect(message()).toBe(ko.labels.validation['after-max']);
      expect(fixButton()).toBeNull();
    });

    it('has no axe violations while it offers a fix', async () => {
      const screen = await renderField();
      await pasteAndLeave(screen, LEAP_MONTH_2024);
      await expect.poll(fixButton).not.toBeNull();

      await expectNoAxeViolations(document.body);
    });
  });

  describe('in a wheel', () => {
    const turn = async (screen: Screen, column: string, key: string): Promise<void> => {
      await focusDirectly(segment(screen, column));
      await userEvent.keyboard(key);
    };

    it('says that a leap month the year lacks was moved, until the month is chosen', async () => {
      const screen = await renderWheel({ defaultValue: '1990-06-23[u-ca=dangi]' });
      expect(message()).toBe('');

      await turn(screen, ko.labels.year, '{ArrowDown}');

      await expect.poll(message).toBe('1991년에는 윤5월이 없어 5월로 맞췄어요.');
      expect(guidance().hasAttribute('data-invalid')).toBe(false);
      expect(fixButton()).toBeNull();
      await turn(screen, ko.labels.month, '{ArrowDown}');
      await expect.poll(message).toBe('');
    });

    it('says that day 30 was moved, until the day is chosen or the year has it again', async () => {
      const screen = await renderWheel({ defaultValue: '1991-10-07[u-ca=dangi]' });

      await turn(screen, ko.labels.month, '{ArrowUp}');
      await expect.poll(message).toBe('음력 1991년 7월은 29일까지라 29일로 맞췄어요.');

      await turn(screen, ko.labels.month, '{ArrowDown}');
      await expect.poll(message).toBe('');
      await turn(screen, ko.labels.month, '{ArrowUp}');
      await expect.poll(message).toBe('음력 1991년 7월은 29일까지라 29일로 맞췄어요.');
      await turn(screen, ko.labels.day, '{ArrowUp}');
      await expect.poll(message).toBe('');
    });

    it('does not blame the calendar for a day cut off by max', async () => {
      const screen = await renderWheel({ defaultValue: '2025-12-20', max: '2026-10-14' });

      await turn(screen, ko.labels.year, '{ArrowDown}');

      await expect.element(segment(screen, ko.labels.month)).toHaveAttribute('aria-valuetext', '10월');
      await settleEffects();
      expect(message()).toBe('');
    });

    it('names the end of the range for a value outside it', async () => {
      await renderWheel({ defaultValue: '2026-10-15', max: '2026-10-14' });

      expect(message()).toBe('2026년 10월 14일까지 고를 수 있어요.');
      expect(fixButton()).toBeNull();
    });

    it('follows the draft of a sheet', async () => {
      const screen = await renderWheel({ defaultValue: '1990-06-23[u-ca=dangi]', presentation: 'sheet' });
      await openSheet({
        initialFocus: segment(screen, ko.labels.year),
        trigger: screen.getByRole('button', { name: endsWith(ko.labels.chooseDate) }),
      });

      await turn(screen, ko.labels.year, '{ArrowDown}');

      await expect.poll(message).toBe('1991년에는 윤5월이 없어 5월로 맞췄어요.');
    });
  });

  describe('texts', () => {
    it('takes a text from the app and keeps the rest', async () => {
      const texts = {
        formatChange: undefined,
        formatMissingLeapMonth: ({ month }: { readonly month: number }): string => `윤${month}월은 없는 달이에요.`,
      };
      const screen = await renderField({ hint: <DateGuidance texts={texts} /> });

      await pasteAndLeave(screen, LEAP_MONTH_2024);

      await expect.poll(message).toBe('윤2월은 없는 달이에요.');
      expect(fixButton()?.textContent).toBe('평달 2월로 바꾸기');
    });

    it('uses English for a locale the app defined, with the date labels of that locale', async () => {
      const screen = await render(
        <LunisolarProvider locale={{ ...en, id: 'fr' }} calendars={[dangi]}>
          <DatePicker presentation="popover" max="2026-10-14" hint={<DateGuidance />} />
          <button type="button">{OUTSIDE}</button>
        </LunisolarProvider>,
      );
      const month = segment(screen, en.labels.month);
      await focusDirectly(month);
      dispatchPaste(month.element(), 'Lunar 2026-09-06');
      await settleEffects();
      await leaveField(screen);

      await expect.poll(message).toBe('Choose a date up to Lunar Month 9 Day 4, 2026.');
    });
  });

  it('tells the developer where it works when used outside a hint', () => {
    expect(() => renderToString(<DateGuidance />)).toThrow(/inside the hint of DatePicker or WheelDatePicker/);
  });
});
