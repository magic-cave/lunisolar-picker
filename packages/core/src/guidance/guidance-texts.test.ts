import { describe, expect, it } from 'vitest';
import { en } from '../locales/en';
import { ja } from '../locales/ja';
import { ko } from '../locales/ko';
import { guidanceTextsFor } from './guidance-texts';

const JUNE = 5;

describe('guidanceTextsFor', () => {
  it.each([
    [ko, '1990년에는 윤5월도 있어요.', '평달 5월 1일 · 양력 6월 23일', '윤5월 1일 · 양력 6월 23일'],
    [en, '1990 also has a leap month 5.', 'Month 5 Day 1 · Solar Jun 23', 'Leap 5 Day 1 · Solar Jun 23'],
    [ja, '1990年には閏5月もあります。', '通常の5月1日・新暦6月23日', '閏5月1日・新暦6月23日'],
  ])('asks about the leap month in locale $id', (locale, question, regularOption, leapOption) => {
    const { leapMonth } = guidanceTextsFor(locale.id);
    const option = { day: 1, month: 5, solarDay: 23, solarMonthName: locale.months.short[JUNE] ?? '', solarYear: 1990 };

    expect(leapMonth.formatQuestion({ month: 5, year: 1990 })).toBe(question);
    expect(leapMonth.formatOption({ ...option, isLeapMonth: false })).toBe(regularOption);
    expect(leapMonth.formatOption({ ...option, isLeapMonth: true })).toBe(leapOption);
  });

  it('falls back to English for a locale the app defined itself', () => {
    expect(guidanceTextsFor('fr')).toBe(guidanceTextsFor('en'));
  });
});
