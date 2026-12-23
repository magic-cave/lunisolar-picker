---
"@lunisolar-picker/core": minor
"@lunisolar-picker/react": minor
---

Let users who typed a lunar birthday in the solar field fix it with one press. With `calendarSwitch="keep-numbers"`, solar 5 May 1990 becomes lunar 5 May 1990 (`'1990-05-28[u-ca=dangi]'`) instead of lunar 11 April. If the new calendar does not have the day, a field keeps the numbers and reports `'invalid-date'`, and a wheel moves to the nearest day.

`DatePicker`, `WheelDatePicker`, `DateField.Root`, `useDateField` and `useWheelDate` take it. The default stays `'keep-day'`, so nothing changes without the prop. In core, the date field event `calendar.set` accepts `calendarSwitch`, and `nearestEpochDay` is new.
