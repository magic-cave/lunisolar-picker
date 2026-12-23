---
"@lunisolar-picker/core": minor
"@lunisolar-picker/react": minor
---

Open an empty picker near the date the user is likely to choose. With `<DatePicker initialDate="1990-01-01" initialView="years" />` a birthday takes three presses (year, month, day) instead of paging back from today. `<WheelDatePicker initialDate="1990-01-01" />` starts its drums there, and returns there after clearing or a form reset.

`Calendar.Root`, `RangeCalendar.Root` and `DateRangePicker` take both props, and `useWheelDate` takes `initialDate`. They never set a value or call `onValueChange`, and a present value wins over both. Without them nothing changes. In core, `createNavigationState` accepts an initial `view`.
