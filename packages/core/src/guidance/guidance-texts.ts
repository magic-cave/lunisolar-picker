export interface LeapMonthQuestion {
  // Goal: 평달과 윤달이 다 있는 달의 번호. 윤5월이면 5
  readonly month: number;
  readonly year: number;
}

export interface LeapMonthOption {
  readonly day: number;
  readonly isLeapMonth: boolean;
  readonly month: number;
  readonly solarDay: number;
  // Goal: 로케일의 짧은 양력 월 이름(months.short). 앱이 만든 로케일이면 그 언어의 이름이 옴
  readonly solarMonthName: string;
  // Goal: 음력 11·12월은 양력으로 다음 해일 수 있어 해까지 적으려는 앱이 씀
  readonly solarYear: number;
}

export interface LeapMonthTexts {
  formatOption(option: LeapMonthOption): string;
  formatQuestion(question: LeapMonthQuestion): string;
}

export interface DateGuidanceTexts {
  // Goal: 누르면 가까운 날로 바꾸는 버튼의 글
  formatChange(change: DateChange): string;
  formatMissingLeapMonth(missing: MissingLeapMonth): string;
  formatPastMonthEnd(monthEnd: MonthEnd): string;
  formatSelectableRange(range: SelectableRangeLabels): string;
}

// Goal: 바뀌는 것만 숫자로 오고 그대로인 것은 null
export interface DateChange {
  readonly day: number | null;
  // Goal: 없는 윤달 대신 갈 평달의 번호
  readonly month: number | null;
}

export interface MissingLeapMonth {
  // Goal: 평달이 짧아 날까지 옮겼을 때만 옮긴 날
  readonly day: number | null;
  // Goal: 휠은 없는 날에 설 수 없어 스스로 평달로 옮김. 참이면 무효 대신 옮긴 사실을 말함
  readonly isMoved: boolean;
  readonly month: number;
  readonly year: number;
}

export interface MonthEnd {
  // Goal: 참이면 휠이 마지막 날로 옮긴 사실을 말함
  readonly isMoved: boolean;
  readonly lastDay: number;
  // Goal: 로케일의 formatHeading이 만든 해와 달 (예: 음력 1991년 7월)
  readonly monthLabel: string;
}

// Goal: 어긴 쪽 끝만 옴. min 앞이면 firstLabel, max 뒤면 lastLabel, 역법 범위 밖이면 둘 다. 음력 날짜에는 역법 이름이 붙어 있음
export interface SelectableRangeLabels {
  readonly firstLabel: string | null;
  readonly lastLabel: string | null;
}

export interface GuidanceTexts {
  readonly dateGuidance: DateGuidanceTexts;
  readonly leapMonth: LeapMonthTexts;
}

const EN: GuidanceTexts = {
  dateGuidance: {
    formatChange: ({ day, month }) =>
      `Change to ${month ? `regular month ${month}` : ''}${month && day ? ', ' : ''}${day ? `day ${day}` : ''}`,
    formatMissingLeapMonth: ({ day, isMoved, month, year }) =>
      `${year} has no leap month ${month}${isMoved ? `, so this moved to month ${month}${day ? `, day ${day}` : ''}` : ''}.`,
    formatPastMonthEnd: ({ isMoved, lastDay, monthLabel }) =>
      `${monthLabel} has only ${lastDay} days${isMoved ? `, so this moved to day ${lastDay}` : ''}.`,
    formatSelectableRange: ({ firstLabel, lastLabel }) =>
      `Choose a date${firstLabel ? ` from ${firstLabel}` : ''}${lastLabel ? ` up to ${lastLabel}` : ''}.`,
  },
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? 'Leap' : 'Month'} ${month} Day ${day} · Solar ${solarMonthName} ${solarDay}`,
    formatQuestion: ({ month, year }) => `${year} also has a leap month ${month}.`,
  },
};

const JA: GuidanceTexts = {
  dateGuidance: {
    formatChange: ({ day, month }) => `${month ? `通常の${month}月` : ''}${day ? `${day}日` : ''}に変更`,
    formatMissingLeapMonth: ({ day, isMoved, month, year }) =>
      `${year}年には閏${month}月${isMoved ? `がないため、${month}月${day ? `${day}日` : ''}に合わせました` : 'はありません'}。`,
    formatPastMonthEnd: ({ isMoved, lastDay, monthLabel }) =>
      `${monthLabel}は${lastDay}日まで${isMoved ? `のため、${lastDay}日に合わせました` : 'です'}。`,
    formatSelectableRange: ({ firstLabel, lastLabel }) =>
      `${firstLabel ? `${firstLabel}から` : ''}${lastLabel ? `${lastLabel}まで` : ''}選べます。`,
  },
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? '閏' : '通常の'}${month}月${day}日・新暦${solarMonthName}${solarDay}日`,
    formatQuestion: ({ month, year }) => `${year}年には閏${month}月もあります。`,
  },
};

const KO: GuidanceTexts = {
  dateGuidance: {
    formatChange: ({ day, month }) =>
      `${month ? `평달 ${month}월` : ''}${month && day ? ' ' : ''}${day ? `${day}일` : ''}로 바꾸기`,
    formatMissingLeapMonth: ({ day, isMoved, month, year }) =>
      `${year}년에는 윤${month}월이 없어${isMoved ? ` ${month}월${day ? ` ${day}일` : ''}로 맞췄어` : ''}요.`,
    formatPastMonthEnd: ({ isMoved, lastDay, monthLabel }) =>
      `${monthLabel}은 ${lastDay}일까지${isMoved ? `라 ${lastDay}일로 맞췄어` : '예'}요.`,
    formatSelectableRange: ({ firstLabel, lastLabel }) =>
      `${firstLabel ? `${firstLabel}부터 ` : ''}${lastLabel ? `${lastLabel}까지 ` : ''}고를 수 있어요.`,
  },
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? '윤' : '평달 '}${month}월 ${day}일 · 양력 ${solarMonthName} ${solarDay}일`,
    formatQuestion: ({ month, year }) => `${year}년에는 윤${month}월도 있어요.`,
  },
};

const TEXTS_BY_LOCALE_ID: Readonly<Record<string, GuidanceTexts>> = { en: EN, ja: JA, ko: KO };

// Constraint: LocaleData의 키로 두면 앱이 만든 로케일이 깨지고 안내를 쓰지 않는 앱의 번들도 커지므로 로케일 id로 찾고, 없는 id는 영어로 보임
export const guidanceTextsFor = (localeId: string): GuidanceTexts => TEXTS_BY_LOCALE_ID[localeId] ?? EN;
