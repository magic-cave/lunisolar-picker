import { type DateString, type MonthCode, parseDate } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { en } from '@lunisolar-picker/core/locales/en';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { dispatchMousePointer } from '../testing/dispatch-mouse-pointer';
import { renderWithHydration } from '../testing/expect-hydration';
import { focusOnce } from '../testing/focus-once';
import { formElementOf } from '../testing/form-element';
import { settleEffects } from '../testing/settle-effects';
import * as Wheel from './parts';
import { type UseWheelDateProps, useWheelDate } from './use-wheel-date';

// Constraint: 부정 단언 전에 정착 애니메이션(220ms)과 그 뒤 알림까지 끝날 시간을 넉넉히 기다림
const SNAP_WAIT_MILLISECONDS = 600;
const TODAY_CHECK_INTERVAL_MILLISECONDS = 60_000;

type ControlledHandlers = {
  readonly onInvalidValue: () => void;
  readonly onValueChange: () => void;
};

type ControlledProbeProps = Omit<UseWheelDateProps, 'value'> & {
  readonly initialValue: string | null;
  readonly resetValue?: string | null | undefined;
};

type JourneyStep =
  | { readonly year: number }
  | { readonly month: MonthCode }
  | { readonly day: number }
  | { readonly calendar: 'dangi' | 'gregory' }
  | { readonly value: string | null };

type JourneyProbeProps = Omit<UseWheelDateProps, 'calendars'> & {
  readonly steps: readonly JourneyStep[];
};

type ProbeSnapshot = {
  readonly entryCalendarId: string;
  readonly fields: unknown;
  readonly value: string | null;
  readonly yearCount: number;
};

const WheelDateProbe = (props: UseWheelDateProps) => {
  const wheelDate = useWheelDate(props);
  const snapshot: ProbeSnapshot = {
    entryCalendarId: wheelDate.entryCalendarId,
    fields: wheelDate.fields,
    value: wheelDate.value,
    yearCount: wheelDate.columns.years.length,
  };
  return (
    <>
      <output>{JSON.stringify(snapshot)}</output>
      <button type="button" onClick={() => wheelDate.selectYear(1991)}>
        1991
      </button>
      <button type="button" onClick={() => wheelDate.selectMonth('M02')}>
        February
      </button>
      <button type="button" onClick={() => wheelDate.selectDay(20)}>
        Day 20
      </button>
      <button type="button" onClick={() => wheelDate.setEntryCalendar('dangi')}>
        Lunar
      </button>
    </>
  );
};

const ControlledProbe = ({ initialValue, resetValue = null, onValueChange, ...props }: ControlledProbeProps) => {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <WheelDateProbe
        {...props}
        value={value}
        onValueChange={(next, details) => {
          setValue(next);
          onValueChange?.(next, details);
        }}
      />
      <button type="button" onClick={() => setValue(resetValue)}>
        Reset
      </button>
    </>
  );
};

const dateStringOf = (value: string): DateString => {
  const parsed = parseDate(value, { calendars: [dangi] });
  if (!parsed.isOk) throw new Error(`unreadable test date: ${value}`);
  return parsed.value.value;
};

const JourneyProbe = ({ steps, ...props }: JourneyProbeProps) => {
  const wheelDate = useWheelDate({ calendars: [dangi], today: '2026-10-14', ...props });
  const takeStep = (step: JourneyStep): void => {
    if ('year' in step) wheelDate.selectYear(step.year);
    else if ('month' in step) wheelDate.selectMonth(step.month);
    else if ('day' in step) wheelDate.selectDay(step.day);
    else if ('calendar' in step) wheelDate.setEntryCalendar(step.calendar);
    else wheelDate.setValue(step.value === null ? null : dateStringOf(step.value));
  };
  return (
    <>
      <Wheel.HiddenInput {...wheelDate.getHiddenInputProps()} />
      {steps.map((step) => (
        <button key={JSON.stringify(step)} type="button" onClick={() => takeStep(step)}>
          {JSON.stringify(step)}
        </button>
      ))}
    </>
  );
};

const ControlledJourneyProbe = ({
  initialValue,
  onValueChange,
  parentValue,
  ...props
}: Omit<JourneyProbeProps, 'value'> & { readonly initialValue: string; readonly parentValue?: string | undefined }) => {
  const [value, setValue] = useState<string | null>(initialValue);
  return (
    <>
      <JourneyProbe
        {...props}
        value={value}
        onValueChange={(next, details) => {
          setValue(next);
          onValueChange?.(next, details);
        }}
      />
      <button type="button" onClick={() => setValue(parentValue ?? null)}>
        Parent value
      </button>
    </>
  );
};

// Goal: 앱(M4)이 하듯 useWheelDate 결과로 Wheel 부품을 그림. 상태 prop 전파·폼 연결을 실제 열로 검증함
const WheelDateColumns = (props: UseWheelDateProps) => {
  const wheelDate = useWheelDate(props);
  return (
    <>
      <Wheel.Root aria-label="Date" {...wheelDate.getWheelRootProps()}>
        <Wheel.Column
          label={wheelDate.labels.year}
          options={wheelDate.columns.years}
          value={wheelDate.fields.year}
          onValueChange={wheelDate.selectYear}
        />
        <Wheel.Column
          label={wheelDate.labels.month}
          options={wheelDate.columns.months}
          value={wheelDate.fields.monthCode}
          onValueChange={wheelDate.selectMonth}
        />
        <Wheel.Column
          label={wheelDate.labels.day}
          options={wheelDate.columns.days}
          value={wheelDate.fields.day}
          onValueChange={wheelDate.selectDay}
        />
        <Wheel.HiddenInput {...wheelDate.getHiddenInputProps()} />
      </Wheel.Root>
      <output>{wheelDate.value ?? 'none'}</output>
    </>
  );
};

const pressSteps = async (screen: Awaited<ReturnType<typeof render>>, steps: readonly JourneyStep[]): Promise<void> => {
  for (const step of steps) {
    await screen.getByRole('button', { name: JSON.stringify(step), exact: true }).click();
    await settleEffects();
  }
};

const reportedValues = (onValueChange: ReturnType<typeof vi.fn>): unknown[] =>
  onValueChange.mock.calls.map(([value]) => value);

const waitForSnap = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, SNAP_WAIT_MILLISECONDS));

const parseSnapshot = (text: string | null | undefined): ProbeSnapshot =>
  // as: 프로브가 그린 JSON은 ProbeSnapshot 모양임
  JSON.parse(text ?? '{}') as ProbeSnapshot;

const readProbe = async (screen: Awaited<ReturnType<typeof render>>): Promise<ProbeSnapshot> =>
  parseSnapshot(screen.getByRole('status').element().textContent);

describe('useWheelDate', () => {
  describe('selection', () => {
    it('replaces a leap month that disappears in the new year with its regular month', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateProbe
          locale={ko}
          calendars={[dangi]}
          defaultValue="1990-06-23[u-ca=dangi]"
          onValueChange={onValueChange}
        />,
      );
      expect((await readProbe(screen)).fields).toEqual({ year: 1990, monthCode: 'M05L', day: 1 });

      await screen.getByRole('button', { name: '1991' }).click();

      await expect.poll(async () => (await readProbe(screen)).fields).toEqual({ year: 1991, monthCode: 'M05', day: 1 });
      expect(onValueChange.mock.calls.at(-1)?.[0]).toMatch(/\[u-ca=dangi\]$/);
    });

    it('moves day 31 to the last day of a shorter Gregorian month', async () => {
      const screen = await render(<WheelDateProbe defaultValue="2026-01-31" />);

      await screen.getByRole('button', { name: 'February' }).click();

      await expect.poll(async () => (await readProbe(screen)).value).toBe('2026-02-28');
    });

    it('starts the wheels from today clamped to the constraints without reporting a value', async () => {
      const screen = await render(<WheelDateProbe today="2026-10-14" max="2026-01-01" />);

      const snapshot = await readProbe(screen);
      expect(snapshot.fields).toEqual({ year: 2026, monthCode: 'M01', day: 1 });
      expect(snapshot.value).toBeNull();
    });

    it.each([
      ['the initial date', { initialDate: '1990-01-01' }, { year: 1990, monthCode: 'M01', day: 1 }],
      [
        'the initial date in the lunar calendar',
        { initialDate: '1990-01-01', defaultEntryCalendar: 'dangi' },
        { year: 1989, monthCode: 'M12', day: 5 },
      ],
      [
        'the initial date moved into the limits',
        { initialDate: '1990-01-01', min: '2000-03-10' },
        { year: 2000, monthCode: 'M03', day: 10 },
      ],
      [
        'today for an unreadable initial date',
        { initialDate: '1990-02-30' },
        { year: 2026, monthCode: 'M10', day: 14 },
      ],
    ] as const)('starts empty wheels from %s without reporting a value', async (_, props, fields) => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateProbe calendars={[dangi]} today="2026-10-14" onValueChange={onValueChange} {...props} />,
      );

      const snapshot = await readProbe(screen);
      await settleEffects();
      expect(snapshot.fields).toEqual(fields);
      expect(snapshot.value).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('commits the shown date on the first selection when there was no value', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<WheelDateProbe today="2026-10-14" onValueChange={onValueChange} />);

      await screen.getByRole('button', { name: 'Day 20' }).click();

      await expect
        .poll(() => onValueChange.mock.calls)
        .toEqual([['2026-10-20', { validity: { isValid: true, reasons: [] } }]]);
    });

    it('renders empty wheels instead of throwing when the constraints lie outside the entry calendar', async () => {
      const screen = await render(
        <WheelDateProbe calendars={[dangi]} defaultEntryCalendar="dangi" max="1800-01-01" today="2026-10-14" />,
      );

      const snapshot = await readProbe(screen);
      expect(snapshot.yearCount).toBe(0);
      expect(snapshot.value).toBeNull();
    });

    it('keeps a present value without a callback when the constraints lie outside its calendar', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateProbe
          calendars={[dangi]}
          value="1990-06-23[u-ca=dangi]"
          max="1800-01-01"
          onValueChange={onValueChange}
        />,
      );
      await settleEffects();

      const snapshot = await readProbe(screen);
      expect(snapshot.value).toBe('1990-06-23[u-ca=dangi]');
      expect(snapshot.yearCount).toBe(0);
      expect(onValueChange.mock.calls).toEqual([]);
    });
  });

  describe('turning past a year and back', () => {
    it.each<
      readonly [name: string, props: UseWheelDateProps, steps: readonly JourneyStep[], reported: readonly string[]]
    >([
      [
        'a leap month',
        { defaultValue: '1990-06-23[u-ca=dangi]' },
        [{ year: 1991 }, { year: 1990 }],
        ['1991-06-12[u-ca=dangi]', '1990-06-23[u-ca=dangi]'],
      ],
      [
        'a lunar 30th',
        { defaultValue: '1990-09-18[u-ca=dangi]' },
        [{ year: 1991 }, { year: 1990 }],
        ['1991-09-07[u-ca=dangi]', '1990-09-18[u-ca=dangi]'],
      ],
      [
        'a lunar 30th after a shorter month',
        { defaultValue: '1990-09-18[u-ca=dangi]' },
        [{ month: 'M06' }, { month: 'M07' }],
        ['1990-08-19[u-ca=dangi]', '1990-09-18[u-ca=dangi]'],
      ],
      ['29 February', { defaultValue: '2024-02-29' }, [{ year: 2025 }, { year: 2024 }], ['2025-02-28', '2024-02-29']],
      [
        'a 31st after a shorter month',
        { defaultValue: '2026-01-31' },
        [{ month: 'M04' }, { month: 'M05' }],
        ['2026-04-30', '2026-05-31'],
      ],
      [
        'the month and day that max cut off',
        { defaultValue: '1990-12-25', max: '2026-10-14' },
        [{ year: 2026 }, { year: 1990 }],
        ['2026-10-14', '1990-12-25'],
      ],
    ])('restores %s and reports each stop once', async (_, props, steps, reported) => {
      const onValueChange = vi.fn();
      const screen = await render(<JourneyProbe {...props} steps={steps} onValueChange={onValueChange} />);

      await pressSteps(screen, steps);

      expect(reportedValues(onValueChange)).toEqual(reported);
    });

    it.each<
      readonly [name: string, props: UseWheelDateProps, steps: readonly JourneyStep[], reported: readonly string[]]
    >([
      [
        'a month chosen in the other year instead of the leap month',
        { defaultValue: '1990-06-23[u-ca=dangi]' },
        [{ year: 1991 }, { month: 'M06' }, { year: 1990 }],
        ['1991-06-12[u-ca=dangi]', '1991-07-12[u-ca=dangi]', '1990-07-22[u-ca=dangi]'],
      ],
      [
        'a day chosen in the other year, in the leap month',
        { defaultValue: '1990-06-23[u-ca=dangi]' },
        [{ year: 1991 }, { day: 20 }, { year: 1990 }],
        ['1991-06-12[u-ca=dangi]', '1991-07-01[u-ca=dangi]', '1990-07-12[u-ca=dangi]'],
      ],
      [
        'a day chosen in the month that max moved to',
        { defaultValue: '1990-12-25', max: '2026-10-14' },
        [{ year: 2026 }, { day: 5 }],
        ['2026-10-14', '2026-10-05'],
      ],
    ])('keeps %s', async (_, props, steps, reported) => {
      const onValueChange = vi.fn();
      const screen = await render(<JourneyProbe {...props} steps={steps} onValueChange={onValueChange} />);

      await pressSteps(screen, steps);

      expect(reportedValues(onValueChange)).toEqual(reported);
    });

    it('restores the 29th when the parent returns every reported value', async () => {
      const onValueChange = vi.fn();
      const steps = [{ year: 2025 }, { year: 2024 }];
      const screen = await render(
        <ControlledJourneyProbe initialValue="2024-02-29" steps={steps} onValueChange={onValueChange} />,
      );

      await pressSteps(screen, steps);

      expect(reportedValues(onValueChange)).toEqual(['2025-02-28', '2024-02-29']);
    });

    it('starts over from another value the parent gives', async () => {
      const onValueChange = vi.fn();
      const steps = [{ year: 2025 }, { year: 2024 }];
      const screen = await render(
        <ControlledJourneyProbe
          initialValue="2024-02-29"
          parentValue="2023-02-28"
          steps={steps}
          onValueChange={onValueChange}
        />,
      );
      await pressSteps(screen, [{ year: 2025 }]);

      await screen.getByRole('button', { name: 'Parent value' }).click();
      await settleEffects();
      await pressSteps(screen, [{ year: 2024 }]);

      expect(reportedValues(onValueChange)).toEqual(['2025-02-28', '2024-02-28']);
    });

    it.each<
      readonly [name: string, defaultValue: string, steps: readonly JourneyStep[], reported: readonly (string | null)[]]
    >([
      [
        'the app sets a value',
        '2024-02-29',
        [{ year: 2025 }, { value: '2023-02-28' }, { year: 2024 }],
        ['2025-02-28', '2023-02-28', '2024-02-28'],
      ],
      [
        'the app clears the value',
        '2024-02-29',
        [{ year: 2025 }, { value: null }, { year: 2024 }],
        ['2025-02-28', null, '2024-02-28'],
      ],
      [
        'the user switches the calendar and back',
        '1990-06-23[u-ca=dangi]',
        [{ year: 1991 }, { calendar: 'gregory' }, { calendar: 'dangi' }, { year: 1990 }],
        ['1991-06-12[u-ca=dangi]', '1991-06-12', '1991-06-12[u-ca=dangi]', '1990-05-24[u-ca=dangi]'],
      ],
    ])('starts over from the shown date after %s', async (_, defaultValue, steps, reported) => {
      const onValueChange = vi.fn();
      const screen = await render(
        <JourneyProbe defaultValue={defaultValue} steps={steps} onValueChange={onValueChange} />,
      );

      await pressSteps(screen, steps);

      expect(reportedValues(onValueChange)).toEqual(reported);
    });

    it('starts over from the default value after a form reset', async () => {
      const onValueChange = vi.fn();
      const steps = [{ year: 2024 }, { day: 29 }, { year: 2025 }];
      const screen = await render(
        <form aria-label="Profile">
          <JourneyProbe name="birthDate" defaultValue="2025-02-28" steps={steps} onValueChange={onValueChange} />
        </form>,
      );
      await pressSteps(screen, steps);
      onValueChange.mockClear();

      formElementOf(screen.getByRole('form')).reset();
      await settleEffects();
      await pressSteps(screen, [{ year: 2024 }]);

      expect(reportedValues(onValueChange)).toEqual(['2024-02-28']);
    });

    it('keeps the leap month when the app names the calendar the wheel already uses', async () => {
      const onValueChange = vi.fn();
      const steps = [{ year: 1991 }, { year: 1990 }];
      const props = { defaultValue: '1990-06-23[u-ca=dangi]', onValueChange, steps };
      const screen = await render(<JourneyProbe {...props} entryCalendar="gregory" />);
      await pressSteps(screen, [{ year: 1991 }]);

      await screen.rerender(<JourneyProbe {...props} entryCalendar="dangi" />);
      await pressSteps(screen, [{ year: 1990 }]);

      expect(reportedValues(onValueChange)).toEqual(['1991-06-12[u-ca=dangi]', '1990-06-23[u-ca=dangi]']);
    });

    it('starts over from the solar date after the app removes the lunar calendar', async () => {
      const props = { defaultValue: '1990-09-18[u-ca=dangi]', today: '2026-10-14' };
      const screen = await render(<WheelDateProbe {...props} calendars={[dangi]} />);
      await screen.getByRole('button', { name: '1991' }).click();
      await expect.poll(async () => (await readProbe(screen)).value).toBe('1991-09-07[u-ca=dangi]');

      await screen.rerender(<WheelDateProbe {...props} />);
      await screen.getByRole('button', { name: 'February' }).click();

      await expect.poll(async () => (await readProbe(screen)).value).toBe('1991-02-07');
    });

    it('turns the drawn columns back to the 29th', async () => {
      const screen = await render(<WheelDateColumns defaultValue="2024-02-29" today="2026-10-14" />);
      await focusOnce(screen.getByRole('spinbutton', { name: en.labels.year }));

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(screen.getByRole('status')).toHaveTextContent('2025-02-28');
      await userEvent.keyboard('{ArrowUp}');

      await expect.element(screen.getByRole('status')).toHaveTextContent('2024-02-29');
      await expect
        .element(screen.getByRole('spinbutton', { name: en.labels.day }))
        .toHaveAttribute('aria-valuenow', '28');
    });
  });

  describe('calendar', () => {
    it('keeps the value calendar over the entry calendar prop and stays silent on mount', async () => {
      const onValueChange = vi.fn();
      const onEntryCalendarChange = vi.fn();
      const screen = await render(
        <WheelDateProbe
          calendars={[dangi]}
          value="1990-06-23[u-ca=dangi]"
          entryCalendar="gregory"
          onValueChange={onValueChange}
          onEntryCalendarChange={onEntryCalendarChange}
        />,
      );
      await settleEffects();

      const snapshot = await readProbe(screen);
      expect(snapshot.entryCalendarId).toBe('dangi');
      expect(snapshot.fields).toEqual({ year: 1990, monthCode: 'M05L', day: 1 });
      expect(onValueChange.mock.calls).toEqual([]);
      expect(onEntryCalendarChange.mock.calls).toEqual([]);
    });

    it('applies the default entry calendar when there is no value', async () => {
      const screen = await render(
        <WheelDateProbe calendars={[dangi]} defaultEntryCalendar="dangi" today="2026-10-14" />,
      );

      const snapshot = await readProbe(screen);
      expect(snapshot.entryCalendarId).toBe('dangi');
      expect(snapshot.fields).toEqual({ year: 2026, monthCode: 'M09', day: 4 });
    });

    it('re-expresses the value in the calendar the user switches to and reports both changes', async () => {
      const onValueChange = vi.fn();
      const onEntryCalendarChange = vi.fn();
      const screen = await render(
        <WheelDateProbe
          calendars={[dangi]}
          defaultValue="2026-10-14"
          onValueChange={onValueChange}
          onEntryCalendarChange={onEntryCalendarChange}
        />,
      );

      await screen.getByRole('button', { name: 'Lunar' }).click();

      await expect.poll(() => onValueChange.mock.calls.at(-1)?.[0]).toBe('2026-10-14[u-ca=dangi]');
      expect(onEntryCalendarChange.mock.calls).toEqual([['dangi']]);
    });

    it('re-expresses the value when the parent changes the entry calendar prop, without a calendar callback', async () => {
      const onValueChange = vi.fn();
      const onEntryCalendarChange = vi.fn();
      const props = { calendars: [dangi], defaultValue: '2026-10-14', onValueChange, onEntryCalendarChange };
      const screen = await render(<WheelDateProbe {...props} entryCalendar="gregory" />);

      await screen.rerender(<WheelDateProbe {...props} entryCalendar="dangi" />);

      await expect.poll(() => onValueChange.mock.calls.map(([value]) => value)).toEqual(['2026-10-14[u-ca=dangi]']);
      expect(onEntryCalendarChange.mock.calls).toEqual([]);
    });

    describe('keeping the numbers', () => {
      it.each([
        ['the same numbers', '1990-05-05', '1990-05-28[u-ca=dangi]', 5],
        ['the nearest day for a 31st', '1990-05-31', '1990-06-22[u-ca=dangi]', 30],
      ])('moves a user switch to %s and reports it once', async (_, defaultValue, reported, day) => {
        const onValueChange = vi.fn();
        const onEntryCalendarChange = vi.fn();
        const screen = await render(
          <WheelDateProbe
            calendars={[dangi]}
            calendarSwitch="keep-numbers"
            {...{ defaultValue, onEntryCalendarChange, onValueChange }}
          />,
        );

        await screen.getByRole('button', { name: 'Lunar' }).click();

        await settleEffects();
        expect((await readProbe(screen)).fields).toEqual({ year: 1990, monthCode: 'M05', day });
        expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([reported]);
        expect(onEntryCalendarChange.mock.calls).toEqual([['dangi']]);
      });

      it('turns a leap month into the regular month when the parent changes the entry calendar', async () => {
        const onValueChange = vi.fn();
        const onEntryCalendarChange = vi.fn();
        const props = {
          calendars: [dangi],
          calendarSwitch: 'keep-numbers',
          defaultValue: '1990-06-27[u-ca=dangi]',
          onEntryCalendarChange,
          onValueChange,
        } as const;
        const screen = await render(<WheelDateProbe {...props} entryCalendar="dangi" />);

        await screen.rerender(<WheelDateProbe {...props} entryCalendar="gregory" />);

        await settleEffects();
        expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['1990-05-05']);
        expect(onEntryCalendarChange).not.toHaveBeenCalled();
      });

      it('stops at max when the same numbers fall after it', async () => {
        const onValueChange = vi.fn();
        const screen = await render(
          <WheelDateProbe
            calendars={[dangi]}
            calendarSwitch="keep-numbers"
            defaultValue="1990-05-05"
            max="1990-05-10"
            onValueChange={onValueChange}
          />,
        );

        await screen.getByRole('button', { name: 'Lunar' }).click();

        await expect
          .poll(() => onValueChange.mock.calls)
          .toEqual([['1990-05-10[u-ca=dangi]', { validity: { isValid: true, reasons: [] } }]]);
      });

      it('reads the numbers of a value set just before the switch in the same handler', async () => {
        const onValueChange = vi.fn();
        const PrefillProbe = () => {
          const wheelDate = useWheelDate({
            calendars: [dangi],
            calendarSwitch: 'keep-numbers',
            defaultValue: '2000-01-01',
            onValueChange,
          });
          const prefill = (value: string): void => {
            const parsed = parseDate(value, { calendars: [dangi] });
            if (parsed.isOk) wheelDate.setValue(parsed.value.value);
            wheelDate.setEntryCalendar('dangi');
          };
          return (
            <>
              <button type="button" onClick={() => prefill('1990-05-05')}>
                Solar numbers
              </button>
              <button type="button" onClick={() => prefill('1985-03-20[u-ca=dangi]')}>
                Lunar date
              </button>
            </>
          );
        };
        const first = await render(<PrefillProbe />);
        await first.getByRole('button', { name: 'Solar numbers' }).click();
        await expect.poll(() => onValueChange.mock.calls.map(([value]) => value)).toEqual(['1990-05-28[u-ca=dangi]']);
        await first.unmount();
        onValueChange.mockClear();

        const second = await render(<PrefillProbe />);
        await second.getByRole('button', { name: 'Lunar date' }).click();
        await expect.poll(() => onValueChange.mock.calls.map(([value]) => value)).toEqual(['1985-03-20[u-ca=dangi]']);
      });

      it('keeps the numbers an empty wheel shows without choosing them', async () => {
        const onValueChange = vi.fn();
        const screen = await render(
          <WheelDateProbe
            calendars={[dangi]}
            calendarSwitch="keep-numbers"
            initialDate="1990-05-05"
            onValueChange={onValueChange}
          />,
        );

        await screen.getByRole('button', { name: 'Lunar' }).click();

        await settleEffects();
        const snapshot = await readProbe(screen);
        expect(snapshot.fields).toEqual({ year: 1990, monthCode: 'M05', day: 5 });
        expect(snapshot.value).toBeNull();
        expect(onValueChange).not.toHaveBeenCalled();
      });
    });
  });

  describe('controlled value', () => {
    it('reports nothing for a controlled null value and reports the first user selection', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <ControlledProbe initialValue={null} today="2026-10-14" onValueChange={onValueChange} />,
      );
      await settleEffects();
      expect((await readProbe(screen)).value).toBeNull();
      expect(onValueChange.mock.calls).toEqual([]);

      await screen.getByRole('button', { name: 'Day 20' }).click();

      await expect.poll(() => onValueChange.mock.calls.map(([value]) => value)).toEqual(['2026-10-20']);
    });

    it('keeps the wheel position when the parent clears the value, without reporting it', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<ControlledProbe initialValue="2026-03-05" onValueChange={onValueChange} />);

      await screen.getByRole('button', { name: 'Reset' }).click();

      await expect.poll(async () => (await readProbe(screen)).value).toBeNull();
      await settleEffects();
      expect((await readProbe(screen)).fields).toEqual({ year: 2026, monthCode: 'M03', day: 5 });
      expect(onValueChange.mock.calls).toEqual([]);
    });

    it('shows a parent-supplied value without reporting it', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <ControlledProbe initialValue="2026-03-05" resetValue="2027-07-07" onValueChange={onValueChange} />,
      );

      await screen.getByRole('button', { name: 'Reset' }).click();

      await expect.poll(async () => (await readProbe(screen)).value).toBe('2027-07-07');
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([]);
    });

    it('reports a user change once and not the parent echo', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<ControlledProbe initialValue="2026-03-05" onValueChange={onValueChange} />);

      await screen.getByRole('button', { name: 'Day 20' }).click();
      await expect.poll(() => onValueChange.mock.calls.length).toBe(1);
      await settleEffects();

      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['2026-03-20']);
    });

    it('keeps a parent value outside the constraints and reports its real validity on the next change', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <ControlledProbe
          calendars={[dangi]}
          initialValue="2026-10-14"
          max="2026-01-01"
          onValueChange={onValueChange}
        />,
      );
      await settleEffects();
      expect(onValueChange.mock.calls).toEqual([]);

      await screen.getByRole('button', { name: 'Lunar' }).click();

      await expect
        .poll(() => onValueChange.mock.calls)
        .toEqual([['2026-10-14[u-ca=dangi]', { validity: { isValid: false, reasons: ['after-max'] } }]]);
    });
  });
  describe('state props', () => {
    it('marks every column aria-invalid when the wheel is invalid', async () => {
      const screen = await render(<WheelDateColumns invalid defaultValue="1990-03-15" today="2026-10-14" />);

      const columns = screen.getByRole('spinbutton').all();
      expect(columns).toHaveLength(3);
      for (const column of columns) {
        await expect.element(column).toHaveAttribute('aria-invalid', 'true');
      }
    });

    it('leaves the columns without aria-invalid when the wheel is valid', async () => {
      const screen = await render(<WheelDateColumns defaultValue="1990-03-15" today="2026-10-14" />);

      await expect.element(screen.getByRole('spinbutton', { name: en.labels.year })).toBeVisible();
      await expect
        .element(screen.getByRole('spinbutton', { name: en.labels.year }))
        .not.toHaveAttribute('aria-invalid');
    });

    it('keeps a disabled wheel still on drag and keys', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateColumns disabled defaultValue="1990-03-15" today="2026-10-14" onValueChange={onValueChange} />,
      );
      const yearColumn = screen.getByRole('spinbutton', { name: en.labels.year }).element();
      const item = screen.getByText('1991').element();
      const { height, top } = item.getBoundingClientRect();

      yearColumn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      await waitForSnap();
      // Constraint: 버튼 없는 move로 끝내 관성 없이 220ms 정착으로 끝나게 함. pointerup은 빠른 합성 이벤트를 큰 속도로 읽어 정착이 대기 시간보다 길어짐
      dispatchMousePointer(item, 'pointerdown', { button: 0, buttons: 1, clientY: top + height / 2 });
      dispatchMousePointer(document, 'pointermove', { buttons: 1, clientY: top - height * 3 });
      dispatchMousePointer(document, 'pointermove', { buttons: 0, clientY: top - height * 3 });
      await waitForSnap();

      await expect.element(screen.getByRole('status')).toHaveTextContent('1990-03-15');
      expect(onValueChange.mock.calls).toEqual([]);
    });

    it('keeps a read-only wheel focusable but unchanged', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateColumns readOnly defaultValue="1990-03-15" today="2026-10-14" onValueChange={onValueChange} />,
      );
      const yearColumn = screen.getByRole('spinbutton', { name: en.labels.year });
      await focusOnce(yearColumn);

      await userEvent.keyboard('{ArrowDown}');
      await waitForSnap();

      await expect.element(yearColumn).toHaveAttribute('aria-readonly', 'true');
      await expect.element(screen.getByRole('status')).toHaveTextContent('1990-03-15');
      expect(onValueChange.mock.calls).toEqual([]);
    });

    it('reports onBlur once when focus leaves the whole wheel, not between columns', async () => {
      const onBlur = vi.fn();
      const screen = await render(
        <>
          <WheelDateColumns defaultValue="1990-03-15" today="2026-10-14" onBlur={onBlur} />
          <button type="button">Next field</button>
        </>,
      );
      const yearColumn = screen.getByRole('spinbutton', { name: en.labels.year });
      await focusOnce(yearColumn);
      await userEvent.keyboard('{Tab}');
      await expect.element(screen.getByRole('spinbutton', { name: en.labels.month })).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();

      await screen.getByRole('button', { name: 'Next field' }).click();

      await expect.poll(() => onBlur.mock.calls.length).toBe(1);
    });
  });

  describe('form', () => {
    it('submits the committed value under its name', async () => {
      const screen = await render(
        <form aria-label="Profile">
          <WheelDateColumns name="birthDate" defaultValue="1990-03-15" today="2026-10-14" />
        </form>,
      );

      expect(new FormData(formElementOf(screen.getByRole('form'))).get('birthDate')).toBe('1990-03-15');
    });

    it('restores the default value when the form resets', async () => {
      const screen = await render(
        <form aria-label="Profile">
          <WheelDateColumns name="birthDate" defaultValue="1990-03-15" today="2026-10-14" />
        </form>,
      );
      const form = formElementOf(screen.getByRole('form'));
      const dayColumn = screen.getByRole('spinbutton', { name: en.labels.day });
      await focusOnce(dayColumn);
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => new FormData(form).get('birthDate')).toBe('1990-03-16');

      form.reset();

      await expect.poll(() => new FormData(form).get('birthDate')).toBe('1990-03-15');
      await expect.element(screen.getByRole('status')).toHaveTextContent('1990-03-15');
    });
  });

  describe('calendars', () => {
    it('falls back to the Gregorian calendar when the entry calendar is removed', async () => {
      const screen = await render(
        <WheelDateProbe calendars={[dangi]} defaultValue="1990-06-23[u-ca=dangi]" today="2026-10-14" />,
      );

      await screen.rerender(<WheelDateProbe defaultValue="1990-06-23[u-ca=dangi]" today="2026-10-14" />);

      const snapshot = await readProbe(screen);
      expect(snapshot.entryCalendarId).toBe('gregory');
      expect(snapshot.fields).toEqual({ year: 1990, monthCode: 'M06', day: 23 });
    });
  });

  describe('removed entry calendar', () => {
    const controlledElement = (calendars: UseWheelDateProps['calendars'], handlers: ControlledHandlers) => (
      <WheelDateProbe
        calendars={calendars}
        value="1990-06-23[u-ca=dangi]"
        today="2026-10-14"
        onValueChange={handlers.onValueChange}
        onInvalidValue={handlers.onInvalidValue}
      />
    );

    it('empties the wheel without reporting a change, and stays quiet when the calendar returns', async () => {
      const handlers = { onValueChange: vi.fn(), onInvalidValue: vi.fn() };
      const screen = await render(controlledElement([dangi], handlers));
      await expect.poll(async () => (await readProbe(screen)).value).toBe('1990-06-23[u-ca=dangi]');

      await screen.rerender(controlledElement([], handlers));
      await settleEffects();

      const emptied = await readProbe(screen);
      expect(emptied.entryCalendarId).toBe('gregory');
      expect(emptied.value).toBeNull();
      expect(handlers.onInvalidValue).toHaveBeenCalledTimes(1);
      expect(handlers.onValueChange).not.toHaveBeenCalled();

      await screen.rerender(controlledElement([dangi], handlers));
      await settleEffects();

      expect((await readProbe(screen)).entryCalendarId).toBe('dangi');
      expect(handlers.onValueChange).not.toHaveBeenCalled();
    });

    it('does not flip an uncontrolled wheel back to the removed calendar when it returns', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <WheelDateProbe calendars={[dangi]} defaultValue="1990-06-23[u-ca=dangi]" onValueChange={onValueChange} />,
      );
      await screen.rerender(<WheelDateProbe defaultValue="1990-06-23[u-ca=dangi]" onValueChange={onValueChange} />);
      await settleEffects();
      const callsAfterRemoval = onValueChange.mock.calls.length;

      await screen.rerender(
        <WheelDateProbe calendars={[dangi]} defaultValue="1990-06-23[u-ca=dangi]" onValueChange={onValueChange} />,
      );
      await settleEffects();

      const snapshot = await readProbe(screen);
      expect(snapshot.entryCalendarId).toBe('gregory');
      expect(snapshot.value).toBe('1990-06-23');
      expect(onValueChange.mock.calls).toHaveLength(callsAfterRemoval);
    });
  });

  describe('hydration', () => {
    it('hydrates the wheel columns without a mismatch', async () => {
      const { recoverableErrors, unmount } = await renderWithHydration(
        <WheelDateColumns defaultValue="1990-03-15" today="2026-10-14" />,
      );

      expect(recoverableErrors).toEqual([]);
      unmount();
    });

    it('follows the current day after hydration while nothing is selected', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
      try {
        vi.setSystemTime(new Date('2026-10-12T12:00:00Z'));
        const { container, recoverableErrors, unmount } = await renderWithHydration(<WheelDateProbe />);
        expect(recoverableErrors).toEqual([]);

        vi.setSystemTime(new Date('2026-10-14T12:00:00Z'));
        await vi.advanceTimersByTimeAsync(TODAY_CHECK_INTERVAL_MILLISECONDS);

        await expect
          .poll(() => parseSnapshot(container.querySelector('output')?.textContent).fields)
          .toEqual({ year: 2026, monthCode: 'M10', day: 14 });
        unmount();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
