# @lunisolar-picker/core

## 0.5.0

### Minor Changes

- 1d9cb76: Ask which month was meant when a lunar date falls in a year with both a regular and a leap month of that number. Put `<LeapMonthChoice />` in the `hint` slot of `DatePicker` or `WheelDatePicker`: for lunar 1 May 1990 it says "1990년에는 윤5월도 있어요." and offers `평달 5월 1일 · 양력 5월 24일` and `윤5월 1일 · 양력 6월 23일`. Until now such a date silently became the regular month, about a month off for people born in the leap month. Nothing is asked in other months, and an app that does not use the component is unchanged.
  
  The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `leapMonthTwinOf` is in the new `@lunisolar-picker/core/guidance` entry. Update the theme together with the react package so the buttons are styled.
- d0b05de: Tell users why a date cannot be used and offer the nearest one. Put `<DateGuidance />` in the `hint` slot of `DatePicker`: after they leave the field, lunar leap 2nd month 15, 2024 shows "2024년에는 윤2월이 없어요." with a `평달 2월로 바꾸기` button, and day 30 of a 29-day month offers the 29th. Dates before `min` or after `max` name the first or last day that can be chosen, in the calendar of the field. Nothing is corrected until the button is pressed. In `WheelDatePicker` it says when the wheel moved off a leap month or day 30 that the year does not have. An app that does not use the component is unchanged.
  
  The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `explainInvalidDate` is in `@lunisolar-picker/core/guidance`, and `useWheelDate` also returns `intendedFields`, the month and day the user chose. Update the theme together with the react package so the button is styled.
- 84895d8: Let users who typed a lunar birthday in the solar field fix it with one press. With `calendarSwitch="keep-numbers"`, solar 5 May 1990 becomes lunar 5 May 1990 (`'1990-05-28[u-ca=dangi]'`) instead of lunar 11 April. If the new calendar does not have the day, a field keeps the numbers and reports `'invalid-date'`, and a wheel moves to the nearest day.
  
  `DatePicker`, `WheelDatePicker`, `DateField.Root`, `useDateField` and `useWheelDate` take it. The default stays `'keep-day'`, so nothing changes without the prop. In core, the date field event `calendar.set` accepts `calendarSwitch`, and `nearestEpochDay` is new.
- d997aa6: Open an empty picker near the date the user is likely to choose. With `<DatePicker initialDate="1990-01-01" initialView="years" />` a birthday takes three presses (year, month, day) instead of paging back from today. `<WheelDatePicker initialDate="1990-01-01" />` starts its drums there, and returns there after clearing or a form reset.
  
  `Calendar.Root`, `RangeCalendar.Root` and `DateRangePicker` take both props, and `useWheelDate` takes `initialDate`. They never set a value or call `onValueChange`, and a present value wins over both. Without them nothing changes. In core, `createNavigationState` accepts an initial `view`.
- 5c10479: Read the calendar written in a pasted date. Pasting `음력 1990. 5. 5`, `1990.5.5(음)`, `Lunar 5/5/1990` or `旧暦1990/5/5` into a solar field now switches the field to lunar and gives `'1990-05-28[u-ca=dangi]'`. Before, it became solar 5 May 1990 without a warning. A saved value such as `1990-06-23[u-ca=dangi]` is read as the day it stores, also in a lunar field.
  
  `onEntryCalendarChange` is called when a paste changes the calendar, and both ends of a range follow. If your app has not enabled the written calendar, the numbers stay in the field and it reports `'invalid-date'`. Text without a calendar is read as before.
  
  In core, a locale can list its short calendar marks in `field.calendarMarks` (Korean has `양` and `음`), and `DateFieldState` has a new `isCalendarUnreadable`.

### Patch Changes

- Updated dependencies [d0b05de]
- Updated dependencies [a1f37ca]
  - @lunisolar-picker/calendar@0.5.0

## 0.4.1

### Patch Changes

- @lunisolar-picker/calendar@0.4.1

## 0.4.0

### Patch Changes

- @lunisolar-picker/calendar@0.4.0

## 0.3.0

### Minor Changes

- 99c808c: Add `DateTimePicker`: one field and one popover for a date and a time, with values in `YYYY-MM-DDTHH:mm` (plus `[u-ca=dangi]` for lunar entries). Add the `DateTimeString` value type, the `DateTimeField` part and `useDateTimeField` hook, `min`/`max` on `TimePicker`, `TimeField` and `TimeList`, and the `--lsp-control-size` theme variable for input height. The `before-min` and `after-max` messages no longer mention dates, since they now also describe times.

### Patch Changes

- Updated dependencies [99c808c]
  - @lunisolar-picker/calendar@0.3.0

## 0.2.1

### Patch Changes

- @lunisolar-picker/calendar@0.2.1

## 0.2.0

### Patch Changes

- @lunisolar-picker/calendar@0.2.0

## 0.1.1

### Patch Changes

- @lunisolar-picker/calendar@0.1.1

## 0.1.0

### Minor Changes

- 671e6e4: First public release. Date, date range, month, wheel and time pickers for React 19 with a headless core, the Mono theme, and optional Korean lunisolar (dangi) dates from KASI data.

### Patch Changes

- Updated dependencies [671e6e4]
  - @lunisolar-picker/calendar@0.1.0
