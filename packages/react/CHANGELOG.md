# @lunisolar-picker/react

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
- 84895d8: Let users who typed a lunar birthday in the solar field fix it with one press. With `calendarSwitch="keep-numbers"`, solar 5 May 1990 becomes lunar 5 May 1990 (`'1990-05-28[u-ca=dangi]'`) instead of lunar 11 April. If the new calendar does not have the day, a field keeps the numbers and reports `'invalid-date'`, and a wheel moves to the nearest day.
  
  `DatePicker`, `WheelDatePicker`, `DateField.Root`, `useDateField` and `useWheelDate` take it. The default stays `'keep-day'`, so nothing changes without the prop. In core, the date field event `calendar.set` accepts `calendarSwitch`, and `nearestEpochDay` is new.
- d997aa6: Open an empty picker near the date the user is likely to choose. With `<DatePicker initialDate="1990-01-01" initialView="years" />` a birthday takes three presses (year, month, day) instead of paging back from today. `<WheelDatePicker initialDate="1990-01-01" />` starts its drums there, and returns there after clearing or a form reset.
  
  `Calendar.Root`, `RangeCalendar.Root` and `DateRangePicker` take both props, and `useWheelDate` takes `initialDate`. They never set a value or call `onValueChange`, and a present value wins over both. Without them nothing changes. In core, `createNavigationState` accepts an initial `view`.
- 5c10479: Read the calendar written in a pasted date. Pasting `음력 1990. 5. 5`, `1990.5.5(음)`, `Lunar 5/5/1990` or `旧暦1990/5/5` into a solar field now switches the field to lunar and gives `'1990-05-28[u-ca=dangi]'`. Before, it became solar 5 May 1990 without a warning. A saved value such as `1990-06-23[u-ca=dangi]` is read as the day it stores, also in a lunar field.
  
  `onEntryCalendarChange` is called when a paste changes the calendar, and both ends of a range follow. If your app has not enabled the written calendar, the numbers stay in the field and it reports `'invalid-date'`. Text without a calendar is read as before.
  
  In core, a locale can list its short calendar marks in `field.calendarMarks` (Korean has `양` and `음`), and `DateFieldState` has a new `isCalendarUnreadable`.

### Patch Changes

- adecddd: The READMEs on npm now also list `DateTimePicker`, `DateTimeField`, `TimeColumns`, `useDateTimeField` and `useWheelTime` in React, and the `--lsp-control-size` token in the theme.
- 8725625: Switch a closed `WheelDatePicker` sheet between solar and lunar when the app changes `entryCalendar`. The same day is now reported in the new calendar and the sheet reopens on it, as the inline wheel already did. Previously the sheet kept opening in the old calendar, so a user could save a solar date while meaning a lunar one.
- a50dd0e: Make pickers with a popover smaller. The popover now uses `@floating-ui/dom` directly instead of `@floating-ui/react-dom`. Its position, flipping and size limits do not change.
- aab943c: Keep the date or time a wheel is heading to when the user confirms, submits the form, or presses a button before the wheel stops. Previously the value from before the turn was saved without any notice.
- 486c645: Bring back the leap month or the 30th when the user turns a date wheel past a year that lacks it and returns. Previously lunar leap 5th month 1, 1990 became regular 5th month 1 after a stop on 1991, and a birthday wheel with `max` set to today kept today's month and day after a stop on this year. Only a month or day the user turns to replaces the remembered one. A value from the app, a calendar switch, clearing or a form reset starts over from the date shown.
- Updated dependencies [1d9cb76]
- Updated dependencies [d0b05de]
- Updated dependencies [84895d8]
- Updated dependencies [a1f37ca]
- Updated dependencies [d997aa6]
- Updated dependencies [5c10479]
  - @lunisolar-picker/core@0.5.0
  - @lunisolar-picker/calendar@0.5.0

## 0.4.1

### Patch Changes

- ec1b34e: Keep picker surfaces inside the nearest modal dialog, including ARIA dialogs, so keyboard focus stays within the host modal.
- @lunisolar-picker/calendar@0.4.1
  - @lunisolar-picker/core@0.4.1

## 0.4.0

### Minor Changes

- a28c71d: Add `timeLayout="columns"` to `DateTimePicker` to pick the hour and the minute in separate columns, and the `TimeColumns.Root` part behind it. Picking an hour keeps the popover open, and picking a minute completes the time.

### Patch Changes

- @lunisolar-picker/calendar@0.4.0
  - @lunisolar-picker/core@0.4.0

## 0.3.0

### Minor Changes

- 99c808c: Add `DateTimePicker`: one field and one popover for a date and a time, with values in `YYYY-MM-DDTHH:mm` (plus `[u-ca=dangi]` for lunar entries). Add the `DateTimeString` value type, the `DateTimeField` part and `useDateTimeField` hook, `min`/`max` on `TimePicker`, `TimeField` and `TimeList`, and the `--lsp-control-size` theme variable for input height. The `before-min` and `after-max` messages no longer mention dates, since they now also describe times.

### Patch Changes

- Updated dependencies [99c808c]
  - @lunisolar-picker/calendar@0.3.0
  - @lunisolar-picker/core@0.3.0

## 0.2.1

### Patch Changes

- 681620e: Sheets and popovers opened from inside a modal `<dialog>` (opened with `showModal()`) now render inside that dialog, so they appear above it and respond to pointer and keyboard input. Escape closes only the picker and leaves the dialog open.
- @lunisolar-picker/calendar@0.2.1
  - @lunisolar-picker/core@0.2.1

## 0.2.0

### Minor Changes

- 638ba08: Add `WheelTimePicker` and the `useWheelTime` hook: hour and minute drums that match `WheelDatePicker` in props, sheet draft behaviour and the Mono theme. Values are 24-hour `HH:mm` strings, `minuteStep` defaults to 1, and an empty picker rests at 12:00.

### Patch Changes

- @lunisolar-picker/calendar@0.2.0
  - @lunisolar-picker/core@0.2.0

## 0.1.1

### Patch Changes

- @lunisolar-picker/calendar@0.1.1
  - @lunisolar-picker/core@0.1.1

## 0.1.0

### Minor Changes

- 671e6e4: First public release. Date, date range, month, wheel and time pickers for React 19 with a headless core, the Mono theme, and optional Korean lunisolar (dangi) dates from KASI data.

### Patch Changes

- Updated dependencies [671e6e4]
  - @lunisolar-picker/calendar@0.1.0
  - @lunisolar-picker/core@0.1.0
