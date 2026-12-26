import type { DateString } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { DateGuidance, DatePicker } from '@lunisolar-picker/react/pickers';
import { useState } from 'react';
import { DemoProvider } from './DemoProvider';

const LUNAR_CALENDARS = [dangi];

// Goal: 음력 1991년 7월 29일로 열어, 일을 30으로 고치고 칸을 벗어나면 이유와 고치는 버튼이 보이게 함
export function DateGuidanceDemo() {
  const [value, setValue] = useState<DateString | null>('1991-09-07[u-ca=dangi]' as DateString);
  return (
    <DemoProvider locale={ko} calendars={LUNAR_CALENDARS}>
      <DatePicker
        aria-label="생년월일"
        hint={<DateGuidance />}
        value={value}
        onValueChange={(next) => setValue(next)}
      />
      <output>value: {JSON.stringify(value)}</output>
    </DemoProvider>
  );
}
