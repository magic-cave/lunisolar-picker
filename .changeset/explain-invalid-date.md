---
"@lunisolar-picker/calendar": patch
"@lunisolar-picker/core": minor
"@lunisolar-picker/react": minor
"@lunisolar-picker/theme": minor
---

Tell users why a date cannot be used and offer the nearest one. Put `<DateGuidance />` in the `hint` slot of `DatePicker`: after they leave the field, lunar leap 2nd month 15, 2024 shows "2024년에는 윤2월이 없어요." with a `평달 2월로 바꾸기` button, and day 30 of a 29-day month offers the 29th. Dates before `min` or after `max` name the first or last day that can be chosen, in the calendar of the field. Nothing is corrected until the button is pressed. In `WheelDatePicker` it says when the wheel moved off a leap month or day 30 that the year does not have. An app that does not use the component is unchanged.

The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `explainInvalidDate` is in `@lunisolar-picker/core/guidance`, and `useWheelDate` also returns `intendedFields`, the month and day the user chose. Update the theme together with the react package so the button is styled.
