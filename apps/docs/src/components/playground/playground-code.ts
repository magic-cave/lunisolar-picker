import type { DateRangeInput } from '@lunisolar-picker/react';

export const SHAPES = ['field', 'wheel', 'calendar', 'range'] as const;
export const LANGUAGES = ['ko', 'en', 'ja'] as const;
export const THEMES = ['light', 'dark'] as const;

export type Language = (typeof LANGUAGES)[number];
export type Shape = (typeof SHAPES)[number];
export type Theme = (typeof THEMES)[number];

export interface PlaygroundOptions {
  readonly isLunar: boolean;
  readonly language: Language;
  readonly shape: Shape;
  readonly theme: Theme;
}

export type PlaygroundValue = string | DateRangeInput | null;

type PickerSource = {
  readonly componentName: string;
  readonly partsImports: readonly string[];
  readonly pickerImport: string | null;
  readonly tag: string;
  readonly valueType: string;
};

const DAY_LABELS: Readonly<Record<Language, string>> = { ko: '생년월일', en: 'Birth date', ja: '生年月日' };
const RANGE_LABELS: Readonly<Record<Language, string>> = { ko: '기간', en: 'Period', ja: '期間' };

// Constraint: 문서는 main에 합치면 npm 배포보다 먼저 공개되므로, 여기서 내보내는 코드는 이미 배포된 0.4.1의 API만 씀
const PICKER_SOURCES: Readonly<Record<Shape, PickerSource>> = {
  field: {
    componentName: 'BirthDatePicker',
    partsImports: ['LunisolarProvider'],
    pickerImport: 'DatePicker',
    tag: 'DatePicker',
    valueType: 'string',
  },
  wheel: {
    componentName: 'BirthDatePicker',
    partsImports: ['LunisolarProvider'],
    pickerImport: 'WheelDatePicker',
    tag: 'WheelDatePicker',
    valueType: 'string',
  },
  calendar: {
    componentName: 'BirthDatePicker',
    partsImports: ['Calendar', 'LunisolarProvider'],
    pickerImport: null,
    tag: 'Calendar.Root',
    valueType: 'string',
  },
  range: {
    componentName: 'PeriodPicker',
    partsImports: ['type DateRangeInput', 'LunisolarProvider'],
    pickerImport: 'DateRangePicker',
    tag: 'DateRangePicker',
    valueType: 'DateRangeInput',
  },
};

const DARK_THEME_EFFECT = `
  // Popovers render at the end of <body>, so the dark theme goes on <html>. Skip this if your app already sets it.
  useEffect(() => {
    document.documentElement.dataset.theme = 'dark';
  }, []);
`;

export const pickerLabel = ({ language, shape }: Pick<PlaygroundOptions, 'language' | 'shape'>): string =>
  (shape === 'range' ? RANGE_LABELS : DAY_LABELS)[language];

export const buildPlaygroundCode = (options: PlaygroundOptions, value: PlaygroundValue): string => {
  const { isLunar, language, theme } = options;
  const { componentName, tag, valueType } = PICKER_SOURCES[options.shape];
  const calendarsProp = isLunar ? ' calendars={CALENDARS}' : '';
  return `'use client';

${importLines(options).join('\n')}
${isLunar ? '\nconst CALENDARS = [dangi];\n' : ''}
export function ${componentName}() {
  const [value, setValue] = useState<${valueType} | null>(${valueLiteral(value)});
${theme === 'dark' ? DARK_THEME_EFFECT : ''}
  return (
    <LunisolarProvider locale={${language}}${calendarsProp}>
      <${tag} aria-label="${pickerLabel(options)}" value={value} onValueChange={(next) => setValue(next)} />
    </LunisolarProvider>
  );
}
`;
};

const importLines = ({ isLunar, language, shape, theme }: PlaygroundOptions): string[] => {
  const { partsImports, pickerImport } = PICKER_SOURCES[shape];
  return [
    "import '@lunisolar-picker/theme/mono.css';",
    ...(isLunar ? ["import { dangi } from '@lunisolar-picker/calendar/dangi';"] : []),
    `import { ${language} } from '@lunisolar-picker/core/locales/${language}';`,
    `import { ${partsImports.join(', ')} } from '@lunisolar-picker/react';`,
    ...(pickerImport ? [`import { ${pickerImport} } from '@lunisolar-picker/react/pickers';`] : []),
    `import { ${theme === 'dark' ? 'useEffect, useState' : 'useState'} } from 'react';`,
  ];
};

const valueLiteral = (value: PlaygroundValue): string => {
  if (value === null) return 'null';
  if (typeof value === 'string') return quote(value);
  return `{
    start: ${quote(value.start)},
    end: ${value.end === null ? 'null' : quote(value.end)},
  }`;
};

const quote = (value: string): string => `'${value}'`;
