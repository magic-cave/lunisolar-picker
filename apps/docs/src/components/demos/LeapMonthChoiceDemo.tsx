import type { DateString } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { CounterpartDate, LeapMonthChoice, WheelDatePicker } from '@lunisolar-picker/react/pickers';
import { useState } from 'react';
import { DemoProvider } from './DemoProvider';

const LUNAR_CALENDARS = [dangi];

// Goal: 1990년 음력 5월 1일로 열어 물음이 바로 보이고, 월을 굴리면 사라지는 것을 보이게 함
export function LeapMonthChoiceDemo() {
  const [value, setValue] = useState<DateString | null>('1990-05-24[u-ca=dangi]' as DateString);
  return (
    <DemoProvider locale={ko} calendars={LUNAR_CALENDARS}>
      <WheelDatePicker
        aria-label="생년월일"
        hint={
          <>
            <CounterpartDate />
            <LeapMonthChoice />
          </>
        }
        value={value}
        onValueChange={(next) => setValue(next)}
      />
      <output>value: {JSON.stringify(value)}</output>
    </DemoProvider>
  );
}
