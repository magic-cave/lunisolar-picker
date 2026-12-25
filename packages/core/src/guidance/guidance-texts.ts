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

export interface GuidanceTexts {
  readonly leapMonth: LeapMonthTexts;
}

const EN: GuidanceTexts = {
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? 'Leap' : 'Month'} ${month} Day ${day} · Solar ${solarMonthName} ${solarDay}`,
    formatQuestion: ({ month, year }) => `${year} also has a leap month ${month}.`,
  },
};

const JA: GuidanceTexts = {
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? '閏' : '通常の'}${month}月${day}日・新暦${solarMonthName}${solarDay}日`,
    formatQuestion: ({ month, year }) => `${year}年には閏${month}月もあります。`,
  },
};

const KO: GuidanceTexts = {
  leapMonth: {
    formatOption: ({ day, isLeapMonth, month, solarDay, solarMonthName }) =>
      `${isLeapMonth ? '윤' : '평달 '}${month}월 ${day}일 · 양력 ${solarMonthName} ${solarDay}일`,
    formatQuestion: ({ month, year }) => `${year}년에는 윤${month}월도 있어요.`,
  },
};

const TEXTS_BY_LOCALE_ID: Readonly<Record<string, GuidanceTexts>> = { en: EN, ja: JA, ko: KO };

// Constraint: LocaleData의 키로 두면 앱이 만든 로케일이 깨지고 안내를 쓰지 않는 앱의 번들도 커지므로 로케일 id로 찾고, 없는 id는 영어로 보임
export const guidanceTextsFor = (localeId: string): GuidanceTexts => TEXTS_BY_LOCALE_ID[localeId] ?? EN;
