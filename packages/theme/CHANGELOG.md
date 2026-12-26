# @lunisolar-picker/theme

## 0.5.0

### Minor Changes

- 1d9cb76: Ask which month was meant when a lunar date falls in a year with both a regular and a leap month of that number. Put `<LeapMonthChoice />` in the `hint` slot of `DatePicker` or `WheelDatePicker`: for lunar 1 May 1990 it says "1990년에는 윤5월도 있어요." and offers `평달 5월 1일 · 양력 5월 24일` and `윤5월 1일 · 양력 6월 23일`. Until now such a date silently became the regular month, about a month off for people born in the leap month. Nothing is asked in other months, and an app that does not use the component is unchanged.
  
  The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `leapMonthTwinOf` is in the new `@lunisolar-picker/core/guidance` entry. Update the theme together with the react package so the buttons are styled.
- ad2a040: Let users check a lunar date before they save it. Put `<CounterpartDate />` in the new `hint` slot of `DatePicker` or `WheelDatePicker` and the same day appears in the other calendar: lunar 11 April 1990 shows "양력 1990년 5월 5일 토요일", and a solar date shows its lunar day. In a wheel sheet the line follows the draft, above Confirm. Outside a picker, use `<CounterpartDate value={saved} />`.
  
  **`displayValue` changes for lunar values.** The text in the `WheelDatePicker` trigger and the `displayValue` passed to `renderTrigger` (`DatePicker`, `DateRangePicker`, `DateTimePicker`, `WheelDatePicker`) now name the calendar, for example `음력 1990. 04. 11` instead of `1990. 04. 11`. If your trigger adds the calendar name itself, remove it. Solar values and stored values do not change.
  
  For your own hint, `usePickerDate()` returns the date on screen, its validity and `setValue`. `useWheelDate` also returns `setValue`. Update the theme together with the react package so the hint is styled.
- 5e4f2e1: Let users enter a lunar date as lunar from the start. When more than one calendar is enabled, `DatePicker` now shows solar and lunar buttons before the field and `WheelDatePicker` shows them above the drums, also in its sheet. Press "Lunar" and type `19900501` to get lunar 1 May 1990.
  
  **Screens with lunar dates turned on get new buttons.** Set `showsCalendarToggle={false}` to keep them as they were. `WheelDatePicker` does not show the buttons when the app sets `entryCalendar`, and pickers with one calendar do not change. In a `DatePicker` with the buttons, switching inside the calendar also switches an empty field.
  
  For your own layouts, use the new parts `DateField.CalendarToggle` and `Wheel.CalendarToggle`. Update the theme together with the react package so the buttons are styled.
- d0b05de: Tell users why a date cannot be used and offer the nearest one. Put `<DateGuidance />` in the `hint` slot of `DatePicker`: after they leave the field, lunar leap 2nd month 15, 2024 shows "2024년에는 윤2월이 없어요." with a `평달 2월로 바꾸기` button, and day 30 of a 29-day month offers the 29th. Dates before `min` or after `max` name the first or last day that can be chosen, in the calendar of the field. Nothing is corrected until the button is pressed. In `WheelDatePicker` it says when the wheel moved off a leap month or day 30 that the year does not have. An app that does not use the component is unchanged.
  
  The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `explainInvalidDate` is in `@lunisolar-picker/core/guidance`, and `useWheelDate` also returns `intendedFields`, the month and day the user chose. Update the theme together with the react package so the button is styled.

### Patch Changes

- adecddd: The READMEs on npm now also list `DateTimePicker`, `DateTimeField`, `TimeColumns`, `useDateTimeField` and `useWheelTime` in React, and the `--lsp-control-size` token in the theme.

## 0.4.1

No changes in this release.

## 0.4.0

### Minor Changes

- a28c71d: Add `timeLayout="columns"` to `DateTimePicker` to pick the hour and the minute in separate columns, and the `TimeColumns.Root` part behind it. Picking an hour keeps the popover open, and picking a minute completes the time.

## 0.3.0

### Minor Changes

- 99c808c: Add `DateTimePicker`: one field and one popover for a date and a time, with values in `YYYY-MM-DDTHH:mm` (plus `[u-ca=dangi]` for lunar entries). Add the `DateTimeString` value type, the `DateTimeField` part and `useDateTimeField` hook, `min`/`max` on `TimePicker`, `TimeField` and `TimeList`, and the `--lsp-control-size` theme variable for input height. The `before-min` and `after-max` messages no longer mention dates, since they now also describe times.

## 0.2.1

No changes in this release.

## 0.2.0

### Minor Changes

- 638ba08: Add `WheelTimePicker` and the `useWheelTime` hook: hour and minute drums that match `WheelDatePicker` in props, sheet draft behaviour and the Mono theme. Values are 24-hour `HH:mm` strings, `minuteStep` defaults to 1, and an empty picker rests at 12:00.

## 0.1.1

### Patch Changes

- f28139d: The Mono theme gives each wheel column a minimum width, so a standalone `Wheel` no longer collapses to nothing inside a container that shrinks to its content.

## 0.1.0

### Minor Changes

- 671e6e4: First public release. Date, date range, month, wheel and time pickers for React 19 with a headless core, the Mono theme, and optional Korean lunisolar (dangi) dates from KASI data.
