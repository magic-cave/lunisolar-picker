import { dangi } from '@lunisolar-picker/calendar/dangi';
import type { LocaleData } from '@lunisolar-picker/core';
import { en } from '@lunisolar-picker/core/locales/en';
import { ja } from '@lunisolar-picker/core/locales/ja';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { Calendar, LunisolarProvider } from '@lunisolar-picker/react';
import { DatePicker, DateRangePicker, WheelDatePicker } from '@lunisolar-picker/react/pickers';
import { type ReactNode, useId, useRef, useState } from 'react';
import {
  buildPlaygroundCode,
  LANGUAGES,
  type Language,
  type PlaygroundOptions,
  type PlaygroundValue,
  pickerLabel,
  SHAPES,
  type Shape,
  THEMES,
  type Theme,
} from './playground-code';
import {
  INITIAL_SELECTION,
  rangeOf,
  type Selection,
  selectDay,
  selectRange,
  writeInCalendar,
} from './playground-selection';
import { changeSiteTheme, useSiteTheme } from './site-theme';

const LUNAR_CALENDARS = [dangi];
const LOCALES: Readonly<Record<Language, LocaleData>> = { ko, en, ja };

const SHAPE_NAMES: Readonly<Record<Shape, string>> = {
  field: 'Field',
  wheel: 'Wheel',
  calendar: 'Calendar',
  range: 'Range',
};
const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { ko: '한국어', en: 'English', ja: '日本語' };
const THEME_NAMES: Readonly<Record<Theme, string>> = { light: 'Light', dark: 'Dark' };

type CopyAttempt = {
  readonly code: string;
  readonly isCopied: boolean;
};

type OptionGroupProps<Option extends string> = {
  readonly isLanguage?: boolean;
  readonly legend: string;
  readonly names: Readonly<Record<Option, string>>;
  readonly onSelect: (option: Option) => void;
  readonly options: readonly Option[];
  readonly selected: Option;
};

type PickerStageProps = {
  readonly onSelectionChange: (selection: Selection) => void;
  readonly options: PlaygroundOptions;
  readonly selection: Selection;
};

export function Playground() {
  const theme = useSiteTheme();
  const [shape, setShape] = useState<Shape>('field');
  const [isLunar, setLunar] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [selection, setSelection] = useState(INITIAL_SELECTION);
  const options: PlaygroundOptions = { isLunar, language, shape, theme };
  const value = shape === 'range' ? rangeOf(selection) : selection.day;

  const switchLunar = (isTurnedOn: boolean): void => {
    setLunar(isTurnedOn);
    setSelection(writeInCalendar(selection, isTurnedOn));
  };

  return (
    <section className="playground" aria-label="Playground">
      <div className="playground-try">
        <div className="playground-options">
          <OptionGroup legend="Shape" names={SHAPE_NAMES} options={SHAPES} selected={shape} onSelect={setShape} />
          <label className="playground-lunar">
            <input type="checkbox" checked={isLunar} onChange={(event) => switchLunar(event.target.checked)} />
            Korean lunar dates
          </label>
          <OptionGroup
            isLanguage
            legend="Language"
            names={LANGUAGE_NAMES}
            options={LANGUAGES}
            selected={language}
            onSelect={setLanguage}
          />
          <OptionGroup
            legend="Theme"
            names={THEME_NAMES}
            options={THEMES}
            selected={theme}
            onSelect={changeSiteTheme}
          />
        </div>
        <div className="playground-stage" lang={language}>
          <PickerStage options={options} selection={selection} onSelectionChange={setSelection} />
        </div>
      </div>
      <div className="playground-result">
        <SavedValue value={value} />
        <CodePanel code={buildPlaygroundCode(options, value)} />
      </div>
    </section>
  );
}

// Constraint: 라디오는 방향키 이동과 선택 상태 알림을 브라우저가 맡으므로 버튼 묶음을 직접 만들지 않음
function OptionGroup<Option extends string>({
  isLanguage = false,
  legend,
  names,
  onSelect,
  options,
  selected,
}: OptionGroupProps<Option>) {
  const groupName = useId();
  return (
    <fieldset className="playground-group">
      <legend>{legend}</legend>
      <div className="playground-choices">
        {options.map((option) => (
          <label key={option} lang={isLanguage ? option : undefined}>
            <input type="radio" name={groupName} checked={option === selected} onChange={() => onSelect(option)} />
            <span>{names[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Constraint: 달력은 처음 그려질 때 값의 역법으로 열리므로, 음력을 켜고 끌 때 key로 새로 그려 화면의 역법을 값과 맞춤
function PickerStage({ onSelectionChange, options, selection }: PickerStageProps) {
  const { isLunar, language } = options;
  return (
    <LunisolarProvider locale={LOCALES[language]} calendars={isLunar ? LUNAR_CALENDARS : undefined}>
      <ShapePicker
        key={isLunar ? 'lunar' : 'solar'}
        options={options}
        selection={selection}
        onSelectionChange={onSelectionChange}
      />
    </LunisolarProvider>
  );
}

function ShapePicker({ onSelectionChange, options, selection }: PickerStageProps): ReactNode {
  const label = pickerLabel(options);
  if (options.shape === 'range') {
    return (
      <DateRangePicker
        aria-label={label}
        value={rangeOf(selection)}
        onValueChange={(next) => onSelectionChange(selectRange(selection, next))}
      />
    );
  }
  const dayProps = {
    'aria-label': label,
    onValueChange: (next: Selection['day']) => onSelectionChange(selectDay(selection, next)),
    value: selection.day,
  };
  if (options.shape === 'wheel') return <WheelDatePicker {...dayProps} />;
  if (options.shape === 'calendar') return <Calendar.Root {...dayProps} />;
  return <DatePicker {...dayProps} />;
}

function SavedValue({ value }: { readonly value: PlaygroundValue }) {
  const labelId = useId();
  const isRange = value !== null && typeof value !== 'string';
  return (
    <p className="playground-value">
      <span id={labelId}>Saved value</span>
      <output aria-labelledby={labelId}>
        {isRange ? (
          <>
            {value.start}
            <br />
            {value.end}
          </>
        ) : (
          (value ?? 'null')
        )}
      </output>
    </p>
  );
}

function CodePanel({ code }: { readonly code: string }) {
  const codeRef = useRef<HTMLElement | null>(null);
  const [lastAttempt, setLastAttempt] = useState<CopyAttempt | null>(null);

  const copyCode = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setLastAttempt({ code, isCopied: true });
    } catch {
      // Constraint: 권한이 없거나 https가 아니면 클립보드를 쓸 수 없으므로 코드를 골라 둬 사용자가 바로 복사하게 함
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current);
      setLastAttempt({ code, isCopied: false });
    }
  };

  return (
    <div className="playground-code">
      <div className="playground-code-bar">
        <button type="button" onClick={copyCode}>
          Copy code
        </button>
        <span role="status">{lastAttempt?.code === code ? describeAttempt(lastAttempt) : ''}</span>
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: 옆으로 넘치는 코드를 키보드로도 스크롤하게 함 */}
      <section className="playground-code-scroll" tabIndex={0} aria-label="Code for this picker">
        <pre>
          <code ref={codeRef}>{code}</code>
        </pre>
      </section>
    </div>
  );
}

// Goal: 옵션이나 값을 바꿔 코드가 달라지면 이전 복사 알림을 지움
const describeAttempt = ({ isCopied }: CopyAttempt): string =>
  isCopied ? 'Copied' : 'Copying is blocked here. The code is selected, so press Ctrl+C or ⌘C.';
