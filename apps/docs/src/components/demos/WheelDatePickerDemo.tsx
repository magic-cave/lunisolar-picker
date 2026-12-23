import type { DateString } from '@lunisolar-picker/calendar';
import { WheelDatePicker } from '@lunisolar-picker/react/pickers';
import { useState } from 'react';
import { DemoProvider } from './DemoProvider';

export function WheelDatePickerDemo() {
  const [value, setValue] = useState<DateString | null>(null);
  return (
    <DemoProvider>
      <WheelDatePicker
        aria-label="Birth date"
        initialDate="1990-01-01"
        presentation="inline"
        value={value}
        onValueChange={(next) => setValue(next)}
      />
      <output>value: {JSON.stringify(value)}</output>
    </DemoProvider>
  );
}
