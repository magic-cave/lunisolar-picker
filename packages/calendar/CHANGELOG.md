# @lunisolar-picker/calendar

## 0.5.0

### Minor Changes

- a1f37ca: Find the solar day of a stored lunar birthday, this year or for the next ten years. `nextAnniversary('1990-06-23[u-ca=dangi]', { calendars: [dangi], from: '2026-12-23' })` from the new `@lunisolar-picker/calendar/anniversary` entry gives `'2027-06-05[u-ca=dangi]'`, and `listAnniversaries` takes a `count`. Both work on a server and also handle solar 29 February.
  
  A leap month birthday moves to the regular month in years without that leap month, and day 30 moves to day 29 in shorter months. Each result says whether it moved and why. Choose another rule with `leapMonth: 'skip'` and `missingDay: 'next-day' | 'skip'`. When the lunar data ends (lunar 30 November 2050), the list says it stopped there with `stoppedBy: 'outside-calendar-range'`.

### Patch Changes

- d0b05de: Tell users why a date cannot be used and offer the nearest one. Put `<DateGuidance />` in the `hint` slot of `DatePicker`: after they leave the field, lunar leap 2nd month 15, 2024 shows "2024년에는 윤2월이 없어요." with a `평달 2월로 바꾸기` button, and day 30 of a 29-day month offers the 29th. Dates before `min` or after `max` name the first or last day that can be chosen, in the calendar of the field. Nothing is corrected until the button is pressed. In `WheelDatePicker` it says when the wheel moved off a leap month or day 30 that the year does not have. An app that does not use the component is unchanged.
  
  The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `explainInvalidDate` is in `@lunisolar-picker/core/guidance`, and `useWheelDate` also returns `intendedFields`, the month and day the user chose. Update the theme together with the react package so the button is styled.

## 0.4.1

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- 99c808c: Add `DateTimePicker`: one field and one popover for a date and a time, with values in `YYYY-MM-DDTHH:mm` (plus `[u-ca=dangi]` for lunar entries). Add the `DateTimeString` value type, the `DateTimeField` part and `useDateTimeField` hook, `min`/`max` on `TimePicker`, `TimeField` and `TimeList`, and the `--lsp-control-size` theme variable for input height. The `before-min` and `after-max` messages no longer mention dates, since they now also describe times.

## 0.2.1

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.1

No changes in this release.

## 0.1.0

### Minor Changes

- 671e6e4: First public release. Date, date range, month, wheel and time pickers for React 19 with a headless core, the Mono theme, and optional Korean lunisolar (dangi) dates from KASI data.
