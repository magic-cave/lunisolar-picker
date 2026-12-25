---
"@lunisolar-picker/core": minor
"@lunisolar-picker/react": minor
"@lunisolar-picker/theme": minor
---

Ask which month was meant when a lunar date falls in a year with both a regular and a leap month of that number. Put `<LeapMonthChoice />` in the `hint` slot of `DatePicker` or `WheelDatePicker`: for lunar 1 May 1990 it says "1990년에는 윤5월도 있어요." and offers `평달 5월 1일 · 양력 5월 24일` and `윤5월 1일 · 양력 6월 23일`. Until now such a date silently became the regular month, about a month off for people born in the leap month. Nothing is asked in other months, and an app that does not use the component is unchanged.

The texts come in English, Japanese and Korean, and the `texts` prop replaces them. For your own UI, `leapMonthTwinOf` is in the new `@lunisolar-picker/core/guidance` entry. Update the theme together with the react package so the buttons are styled.
