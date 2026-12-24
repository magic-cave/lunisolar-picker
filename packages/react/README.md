# @lunisolar-picker/react

[![npm](https://img.shields.io/npm/v/@lunisolar-picker/react)](https://www.npmjs.com/package/@lunisolar-picker/react)

React 19 hooks, unstyled parts and finished pickers for lunisolar-picker.

```sh
pnpm add @lunisolar-picker/react @lunisolar-picker/core @lunisolar-picker/calendar @lunisolar-picker/theme
```

```tsx
import { LunisolarProvider } from '@lunisolar-picker/react';
import {
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  MonthPicker,
  TimePicker,
  WheelDatePicker,
  WheelTimePicker,
} from '@lunisolar-picker/react/pickers';
```

- Finished pickers (`/pickers`): `DatePicker`, `DateTimePicker`, `DateRangePicker`, `MonthPicker`, `WheelDatePicker`, `WheelTimePicker`, `TimePicker`.
- Parts: `Calendar`, `RangeCalendar`, `MonthCalendar`, `TimeList`, `TimeColumns`, `DateField`, `DateRangeField`, `DateTimeField`, `TimeField`, `Wheel`, `Popover`, `Sheet`.
- Hooks: `useCalendar`, `useRangeCalendar`, `useMonthCalendar`, `useDateField`, `useDateRangeField`, `useDateTimeField`, `useTimeField`, `useWheel`, `useWheelDate`, `useWheelTime`.

Every entry is marked `"use client"`. Parts render `data-lsp-part` and state attributes instead of class names; load `@lunisolar-picker/theme` or style them yourself.

## Links

- [Documentation](https://lunisolar.magic-cave.com/)
- [Repository](https://github.com/magic-cave/lunisolar-picker) · [Issues](https://github.com/magic-cave/lunisolar-picker/issues)
- [Changelog](https://github.com/magic-cave/lunisolar-picker/blob/main/packages/react/CHANGELOG.md)

## License

MIT
