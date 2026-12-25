# @lunisolar-picker/theme

## 0.5.0

### Minor Changes

- ad2a040: Let users check a lunar date before they save it. Put `<CounterpartDate />` in the new `hint` slot of `DatePicker` or `WheelDatePicker` and the same day appears in the other calendar: lunar 11 April 1990 shows "양력 1990년 5월 5일 토요일", and a solar date shows its lunar day. In a wheel sheet the line follows the draft, above Confirm. Outside a picker, use `<CounterpartDate value={saved} />`.
  
  **`displayValue` changes for lunar values.** The text in the `WheelDatePicker` trigger and the `displayValue` passed to `renderTrigger` (`DatePicker`, `DateRangePicker`, `DateTimePicker`, `WheelDatePicker`) now name the calendar, for example `음력 1990. 04. 11` instead of `1990. 04. 11`. If your trigger adds the calendar name itself, remove it. Solar values and stored values do not change.
  
  For your own hint, `usePickerDate()` returns the date on screen, its validity and `setValue`. `useWheelDate` also returns `setValue`. Update the theme together with the react package so the hint is styled.
- 5e4f2e1: Let users enter a lunar date as lunar from the start. When more than one calendar is enabled, `DatePicker` now shows solar and lunar buttons before the field and `WheelDatePicker` shows them above the drums, also in its sheet. Press "Lunar" and type `19900501` to get lunar 1 May 1990.
  
  **Screens with lunar dates turned on get new buttons.** Set `showsCalendarToggle={false}` to keep them as they were. `WheelDatePicker` does not show the buttons when the app sets `entryCalendar`, and pickers with one calendar do not change. In a `DatePicker` with the buttons, switching inside the calendar also switches an empty field.
  
  For your own layouts, use the new parts `DateField.CalendarToggle` and `Wheel.CalendarToggle`. Update the theme together with the react package so the buttons are styled.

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
