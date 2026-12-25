---
"@lunisolar-picker/core": minor
"@lunisolar-picker/react": minor
---

Read the calendar written in a pasted date. Pasting `음력 1990. 5. 5`, `1990.5.5(음)`, `Lunar 5/5/1990` or `旧暦1990/5/5` into a solar field now switches the field to lunar and gives `'1990-05-28[u-ca=dangi]'`. Before, it became solar 5 May 1990 without a warning. A saved value such as `1990-06-23[u-ca=dangi]` is read as the day it stores, also in a lunar field.

`onEntryCalendarChange` is called when a paste changes the calendar, and both ends of a range follow. If your app has not enabled the written calendar, the numbers stay in the field and it reports `'invalid-date'`. Text without a calendar is read as before.

In core, a locale can list its short calendar marks in `field.calendarMarks` (Korean has `양` and `음`), and `DateFieldState` has a new `isCalendarUnreadable`.
