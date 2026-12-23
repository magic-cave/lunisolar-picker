---
"@lunisolar-picker/react": patch
---

Bring back the leap month or the 30th when the user turns a date wheel past a year that lacks it and returns. Previously lunar leap 5th month 1, 1990 became regular 5th month 1 after a stop on 1991, and a birthday wheel with `max` set to today kept today's month and day after a stop on this year. Only a month or day the user turns to replaces the remembered one. A value from the app, a calendar switch, clearing or a form reset starts over from the date shown.
