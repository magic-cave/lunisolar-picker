import '@lunisolar-picker/theme/mono.css';
import type { CSSProperties, ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Calendar, RangeCalendar } from '../index';
import {
  CounterpartDate,
  DateGuidance,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  LeapMonthChoice,
  MonthPicker,
  TimePicker,
  WheelDatePicker,
  WheelTimePicker,
} from '../pickers/index';
import { KoreanProvider } from '../testing/korean-fixture';

// Constraint: vitest.visual.config.ts의 viewport를 다시 적지 않도록 처음 크기를 읽어 둠
const CONFIGURED_VIEWPORT: Viewport = { height: window.innerHeight, width: window.innerWidth };
// Goal: 두 달을 나란히 두는 web-console 데스크톱 폭. 기본 폭(480)에서는 두 달이 세로로 쌓여 화면 밖으로 나감. Linux 글꼴 폭 차이를 견디도록 여유를 둠
const SIDE_BY_SIDE_VIEWPORT: Viewport = { height: 768, width: 1024 };
const DATE_TIME_VALUE = '2026-11-24T14:30';
const STAGE_ID = 'stage';
const SUBJECTS: readonly Subject[] = [
  { name: 'calendar', hasPopover: false, element: <Calendar.Root defaultValue="2026-10-20" /> },
  {
    name: 'range-calendar',
    hasPopover: false,
    element: <RangeCalendar.Root defaultValue={{ start: '2026-10-13', end: '2026-10-17' }} />,
  },
  {
    name: 'date-picker',
    hasPopover: true,
    element: <DatePicker presentation="popover" defaultOpen defaultValue="2026-10-20" />,
  },
  {
    name: 'date-range-picker',
    hasPopover: true,
    element: (
      <DateRangePicker
        presentation="popover"
        defaultOpen
        numberOfMonths={2}
        defaultValue={{ start: '2026-10-13', end: '2026-11-03' }}
      />
    ),
    viewport: SIDE_BY_SIDE_VIEWPORT,
  },
  {
    name: 'month-picker',
    hasPopover: true,
    element: <MonthPicker presentation="popover" defaultOpen defaultValue="2026-10" />,
  },
  {
    name: 'time-picker',
    hasPopover: true,
    element: <TimePicker presentation="popover" defaultOpen minuteStep={30} defaultValue="09:30" />,
  },
  {
    name: 'date-time-picker-closed',
    hasPopover: false,
    element: <DateTimePicker presentation="popover" defaultValue={DATE_TIME_VALUE} />,
  },
  {
    name: 'date-time-picker-open',
    hasPopover: true,
    element: (
      <DateTimePicker
        presentation="popover"
        defaultOpen
        defaultValue={DATE_TIME_VALUE}
        min="2026-11-24T14:10"
        today="2026-11-24"
      />
    ),
  },
  {
    name: 'date-time-picker-columns-open',
    hasPopover: true,
    element: (
      <DateTimePicker
        presentation="popover"
        defaultOpen
        defaultValue={DATE_TIME_VALUE}
        min="2026-11-24T14:10"
        minuteStep={5}
        timeLayout="columns"
        today="2026-11-24"
      />
    ),
  },
  { name: 'wheel-date-picker', hasPopover: false, element: <WheelDatePicker defaultValue="1990-03-15" /> },
  {
    name: 'date-picker-lunar',
    hasPopover: false,
    element: <DatePicker presentation="popover" defaultValue="1990-06-23[u-ca=dangi]" hint={<CounterpartDate />} />,
  },
  {
    // Constraint: 무효 칸은 값으로 만들 수 없어(값은 늘 있는 날임) max 뒤의 값으로 이유 줄과 위험색을 찍음
    name: 'date-picker-invalid',
    hasPopover: false,
    element: (
      <DatePicker
        presentation="popover"
        defaultValue="1990-06-23[u-ca=dangi]"
        hint={<DateGuidance />}
        max="1990-06-22"
      />
    ),
  },
  {
    name: 'wheel-date-picker-lunar-sheet',
    hasPopover: true,
    element: (
      <WheelDatePicker
        presentation="sheet"
        defaultOpen
        defaultValue="1990-06-23[u-ca=dangi]"
        hint={<CounterpartDate />}
      />
    ),
    stageStyle: { inset: 0, position: 'fixed' },
  },
  {
    name: 'wheel-date-picker-leap-month-sheet',
    hasPopover: true,
    element: (
      <WheelDatePicker
        presentation="sheet"
        defaultOpen
        defaultValue="1990-05-24[u-ca=dangi]"
        hint={
          <>
            <CounterpartDate />
            <LeapMonthChoice />
          </>
        }
      />
    ),
    stageStyle: { inset: 0, position: 'fixed' },
  },
  { name: 'wheel-time-picker', hasPopover: false, element: <WheelTimePicker defaultValue="09:30" /> },
];
const THEMES = ['light', 'dark'] as const;

type Subject = {
  readonly element: ReactElement;
  // Goal: 처음부터 열린 팝오버가 포털로 그려질 때까지 기다린 뒤 찍음
  readonly hasPopover: boolean;
  readonly name: string;
  // Goal: 시트는 화면 폭을 다 쓰므로 무대도 화면을 채워 시트가 잘리지 않게 함
  readonly stageStyle?: CSSProperties | undefined;
  readonly viewport?: Viewport | undefined;
};

type Viewport = {
  readonly height: number;
  readonly width: number;
};

// Goal: 요소 스크린샷은 그 상자만큼 페이지를 잘라 찍으므로, body로 포털된 팝오버가 무대 밖으로 나가 잘리면 기준 이미지가 팝오버를 놓침. 찍기 전에 막음
const expectSurfacesInsideStage = (): void => {
  const stage = page.getByTestId(STAGE_ID).element().getBoundingClientRect();
  const surfaces = Array.from(document.querySelectorAll('[role="dialog"]'), (surface) =>
    surface.getBoundingClientRect(),
  );
  surfaces.forEach((surface) => {
    expect(surface.left).toBeGreaterThanOrEqual(stage.left);
    expect(surface.top).toBeGreaterThanOrEqual(stage.top);
    expect(surface.right).toBeLessThanOrEqual(stage.right);
    expect(surface.bottom).toBeLessThanOrEqual(stage.bottom);
  });
};

// Goal: 시트가 아래에서 올라오는 도중에 찍히면 무대 밖으로 나간 것으로 보이므로 움직임이 끝난 뒤 찍음
const waitForSurfaceAnimations = async (): Promise<void> => {
  const surfaces = Array.from(document.querySelectorAll('[role="dialog"]'));
  await Promise.all(surfaces.flatMap((surface) => surface.getAnimations()).map((animation) => animation.finished));
};

// Constraint: 팝오버는 body로 포털되므로 무대가 아니라 html에 테마를 둠. 무대에만 두면 다크 기준 이미지에 밝은 팝오버가 찍힘 (preflight 2.17, 계약 §4)
afterEach(async () => {
  document.documentElement.removeAttribute('data-theme');
  await page.viewport(CONFIGURED_VIEWPORT.width, CONFIGURED_VIEWPORT.height);
});

describe.each(THEMES)('pickers in %s mode', (theme) => {
  it.each(SUBJECTS)('$name', async ({ element, hasPopover, name, stageStyle, viewport }) => {
    document.documentElement.setAttribute('data-theme', theme);
    if (viewport) await page.viewport(viewport.width, viewport.height);
    await render(
      <div data-testid={STAGE_ID} style={{ padding: 16, minHeight: 480, background: 'var(--lsp-bg)', ...stageStyle }}>
        <KoreanProvider hasLunar>{element}</KoreanProvider>
      </div>,
    );
    if (hasPopover) {
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await waitForSurfaceAnimations();
    }

    expectSurfacesInsideStage();
    await expect.element(page.getByTestId(STAGE_ID)).toMatchScreenshot(`${name}-${theme}`);
  });
});
