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

  it.each([
    [
      ko,
      ['2024년에는 윤2월이 없어요.', '음력 1991년 7월은 29일까지예요.'],
      ['평달 2월로 바꾸기', '29일로 바꾸기', '평달 2월 29일로 바꾸기'],
      [
        '2024년에는 윤2월이 없어 2월로 맞췄어요.',
        '2024년에는 윤2월이 없어 2월 29일로 맞췄어요.',
        '음력 1991년 7월은 29일까지라 29일로 맞췄어요.',
      ],
    ],
    [
      en,
      ['2024 has no leap month 2.', 'Month 7, 1991 (Lunar) has only 29 days.'],
      ['Change to regular month 2', 'Change to day 29', 'Change to regular month 2, day 29'],
      [
        '2024 has no leap month 2, so this moved to month 2.',
        '2024 has no leap month 2, so this moved to month 2, day 29.',
        'Month 7, 1991 (Lunar) has only 29 days, so this moved to day 29.',
      ],
    ],
    [
      ja,
      ['2024年には閏2月はありません。', '旧暦 1991年7月は29日までです。'],
      ['通常の2月に変更', '29日に変更', '通常の2月29日に変更'],
      [
        '2024年には閏2月がないため、2月に合わせました。',
        '2024年には閏2月がないため、2月29日に合わせました。',
        '旧暦 1991年7月は29日までのため、29日に合わせました。',
      ],
    ],
  ])('explains a date that does not exist in locale $id', (locale, causes, changes, moves) => {
    const { dateGuidance } = guidanceTextsFor(locale.id);
    const leapMonth = { day: null, isMoved: false, month: 2, year: 2024 };
    const monthLabel = locale.formatHeading({ year: 1991, monthCode: 'M07' }, 'dangi');
    const monthEnd = { isMoved: false, lastDay: 29, monthLabel };

    expect([dateGuidance.formatMissingLeapMonth(leapMonth), dateGuidance.formatPastMonthEnd(monthEnd)]).toEqual(causes);
    expect([
      dateGuidance.formatChange({ day: null, month: 2 }),
      dateGuidance.formatChange({ day: 29, month: null }),
      dateGuidance.formatChange({ day: 29, month: 2 }),
    ]).toEqual(changes);
    expect([
      dateGuidance.formatMissingLeapMonth({ ...leapMonth, isMoved: true }),
      dateGuidance.formatMissingLeapMonth({ ...leapMonth, day: 29, isMoved: true }),
      dateGuidance.formatPastMonthEnd({ ...monthEnd, isMoved: true }),
    ]).toEqual(moves);
  });

  it.each([
    [ko, ['1일부터 고를 수 있어요.', '2일까지 고를 수 있어요.', '1일부터 2일까지 고를 수 있어요.']],
    [en, ['Choose a date from 1일.', 'Choose a date up to 2일.', 'Choose a date from 1일 up to 2일.']],
    [ja, ['1일から選べます。', '2일まで選べます。', '1일から2일まで選べます。']],
  ])('names only the broken end of the range in locale $id', (locale, sentences) => {
    const { formatSelectableRange } = guidanceTextsFor(locale.id).dateGuidance;

    expect([
      formatSelectableRange({ firstLabel: '1일', lastLabel: null }),
      formatSelectableRange({ firstLabel: null, lastLabel: '2일' }),
      formatSelectableRange({ firstLabel: '1일', lastLabel: '2일' }),
    ]).toEqual(sentences);
  });

  it('falls back to English for a locale the app defined itself', () => {
    expect(guidanceTextsFor('fr')).toBe(guidanceTextsFor('en'));
  });
});
