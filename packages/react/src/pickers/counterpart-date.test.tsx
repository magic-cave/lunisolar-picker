import { dangi } from '@lunisolar-picker/calendar/dangi';
import type { LocaleData } from '@lunisolar-picker/core';
import { en } from '@lunisolar-picker/core/locales/en';
import { ja } from '@lunisolar-picker/core/locales/ja';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { LunisolarProvider } from '../index';
import { KoreanProvider } from '../testing/korean-fixture';
import { CounterpartDate, usePickerDate } from './index';

const lineText = (): string | null | undefined =>
  document.querySelector('[data-lsp-part="counterpart-date"]')?.textContent;

describe('CounterpartDate', () => {
  it.each([
    ['1990-05-05', '음력 1990년 4월 11일 토요일'],
    ['1990-05-05[u-ca=dangi]', '양력 1990년 5월 5일 토요일'],
    ['1990-06-23', '음력 1990년 윤5월 1일 토요일'],
  ])('writes %s in the other calendar without a picker', async (value, expected) => {
    await render(
      <KoreanProvider hasLunar>
        <CounterpartDate value={value} />
      </KoreanProvider>,
    );

    expect(lineText()).toBe(expected);
  });

  it.each<[LocaleData, string]>([
    [en, 'Lunar'],
    [ja, '旧暦'],
    [ko, '음력'],
  ])('names the calendar once in locale $id', async (locale, name) => {
    await render(
      <LunisolarProvider locale={locale} calendars={[dangi]}>
        <CounterpartDate value="1990-05-05" />
      </LunisolarProvider>,
    );

    expect(lineText()?.split(name)).toHaveLength(2);
  });

  it.each([
    ['an empty value', ''],
    ['null', null],
    ['no value', undefined],
    ['an impossible date', '2026-02-30'],
    ['a day before the lunar table', '1899-12-31'],
    ['a day after the lunar table', '2060-01-01'],
  ])('leaves the line empty for %s', async (_, value) => {
    await render(
      <KoreanProvider hasLunar>
        <CounterpartDate value={value} />
      </KoreanProvider>,
    );

    expect(lineText()).toBe('');
  });

  it('leaves the line empty when the app enables one calendar', async () => {
    await render(
      <KoreanProvider>
        <CounterpartDate value="1990-05-05" />
      </KoreanProvider>,
    );

    expect(lineText()).toBe('');
  });
});

describe('usePickerDate', () => {
  const ValueReader = (): string => String(usePickerDate().value);

  it('tells the developer where it works when used outside a hint', () => {
    expect(() => renderToString(<ValueReader />)).toThrow(/inside the hint of DatePicker or WheelDatePicker/);
  });
});
