import { describe, expect, it } from 'vitest';
import {
  buildPlaygroundCode,
  LANGUAGES,
  type PlaygroundOptions,
  type PlaygroundValue,
  SHAPES,
  THEMES,
} from './playground-code';

const DAY = '1990-06-23';
const LUNAR_DAY = '1990-06-23[u-ca=dangi]';

const DEFAULT_OPTIONS: PlaygroundOptions = { isLunar: true, language: 'en', shape: 'field', theme: 'light' };

const COMBINATIONS = SHAPES.flatMap((shape) =>
  LANGUAGES.flatMap((language) =>
    THEMES.flatMap((theme) => [true, false].map((isLunar) => ({ isLunar, language, shape, theme }))),
  ),
);

const PICKER_TAGS = {
  field: '<DatePicker ',
  wheel: '<WheelDatePicker ',
  calendar: '<Calendar.Root ',
  range: '<DateRangePicker ',
} as const;

const valueFor = ({ isLunar, shape }: PlaygroundOptions): PlaygroundValue => {
  const day = isLunar ? LUNAR_DAY : DAY;
  return shape === 'range' ? { start: day, end: day } : day;
};

const importedNames = (code: string): string[] =>
  [...code.matchAll(/^import \{ (.+) \} from/gm)].flatMap((match) =>
    (match[1] ?? '').split(', ').map((name) => name.replace('type ', '')),
  );

describe('buildPlaygroundCode', () => {
  it('builds a component that runs as pasted', () => {
    expect(buildPlaygroundCode(DEFAULT_OPTIONS, LUNAR_DAY)).toBe(`'use client';

import '@lunisolar-picker/theme/mono.css';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { en } from '@lunisolar-picker/core/locales/en';
import { LunisolarProvider } from '@lunisolar-picker/react';
import { DatePicker } from '@lunisolar-picker/react/pickers';
import { useState } from 'react';

const CALENDARS = [dangi];

export function BirthDatePicker() {
  const [value, setValue] = useState<string | null>('1990-06-23[u-ca=dangi]');

  return (
    <LunisolarProvider locale={en} calendars={CALENDARS}>
      <DatePicker aria-label="Birth date" value={value} onValueChange={(next) => setValue(next)} />
    </LunisolarProvider>
  );
}
`);
  });

  it('builds a dark solar date range in Japanese', () => {
    const options: PlaygroundOptions = { isLunar: false, language: 'ja', shape: 'range', theme: 'dark' };

    expect(buildPlaygroundCode(options, { start: '1990-06-23', end: '1990-06-29' })).toBe(`'use client';

import '@lunisolar-picker/theme/mono.css';
import { ja } from '@lunisolar-picker/core/locales/ja';
import { type DateRangeInput, LunisolarProvider } from '@lunisolar-picker/react';
import { DateRangePicker } from '@lunisolar-picker/react/pickers';
import { useEffect, useState } from 'react';

export function PeriodPicker() {
  const [value, setValue] = useState<DateRangeInput | null>({
    start: '1990-06-23',
    end: '1990-06-29',
  });

  // Popovers render at the end of <body>, so the dark theme goes on <html>. Skip this if your app already sets it.
  useEffect(() => {
    document.documentElement.dataset.theme = 'dark';
  }, []);

  return (
    <LunisolarProvider locale={ja}>
      <DateRangePicker aria-label="期間" value={value} onValueChange={(next) => setValue(next)} />
    </LunisolarProvider>
  );
}
`);
  });

  it('starts empty when the value was cleared', () => {
    expect(buildPlaygroundCode(DEFAULT_OPTIONS, null)).toContain('useState<string | null>(null)');
    expect(buildPlaygroundCode({ ...DEFAULT_OPTIONS, shape: 'range' }, null)).toContain(
      'useState<DateRangeInput | null>(null)',
    );
  });

  describe.each(COMBINATIONS)('$shape, lunar $isLunar, $language, $theme', (options) => {
    const code = buildPlaygroundCode(options, valueFor(options));

    it('renders only the chosen picker', () => {
      const renderedShapes = SHAPES.filter((shape) => code.includes(PICKER_TAGS[shape]));

      expect(renderedShapes).toEqual([options.shape]);
    });

    it('sets the chosen calendar, language and theme and no other', () => {
      expect(code.includes('dangi')).toBe(options.isLunar);
      expect(code.includes('calendars={CALENDARS}')).toBe(options.isLunar);
      expect(LANGUAGES.filter((language) => code.includes(`/locales/${language}'`))).toEqual([options.language]);
      expect(code).toContain(`locale={${options.language}}`);
      expect(code.includes("dataset.theme = 'dark'")).toBe(options.theme === 'dark');
    });

    it('uses every import', () => {
      const body = code.slice(code.lastIndexOf("';\n\n"));
      const unusedNames = importedNames(code).filter((name) => !new RegExp(`\\b${name}\\b`).test(body));

      expect(unusedNames).toEqual([]);
    });
  });
});
