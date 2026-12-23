---
"@lunisolar-picker/react": minor
"@lunisolar-picker/theme": minor
---

Let users check a lunar date before they save it. Put `<CounterpartDate />` in the new `hint` slot of `DatePicker` or `WheelDatePicker` and the same day appears in the other calendar: lunar 11 April 1990 shows "양력 1990년 5월 5일 토요일", and a solar date shows its lunar day. In a wheel sheet the line follows the draft, above Confirm. Outside a picker, use `<CounterpartDate value={saved} />`.

**`displayValue` changes for lunar values.** The text in the `WheelDatePicker` trigger and the `displayValue` passed to `renderTrigger` (`DatePicker`, `DateRangePicker`, `DateTimePicker`, `WheelDatePicker`) now name the calendar, for example `음력 1990. 04. 11` instead of `1990. 04. 11`. If your trigger adds the calendar name itself, remove it. Solar values and stored values do not change.

For your own hint, `usePickerDate()` returns the date on screen, its validity and `setValue`. `useWheelDate` also returns `setValue`. Update the theme together with the react package so the hint is styled.
