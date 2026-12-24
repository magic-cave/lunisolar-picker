---
"@lunisolar-picker/calendar": minor
---

Find the solar day of a stored lunar birthday, this year or for the next ten years. `nextAnniversary('1990-06-23[u-ca=dangi]', { calendars: [dangi], from: '2026-12-23' })` from the new `@lunisolar-picker/calendar/anniversary` entry gives `'2027-06-05[u-ca=dangi]'`, and `listAnniversaries` takes a `count`. Both work on a server and also handle solar 29 February.

A leap month birthday moves to the regular month in years without that leap month, and day 30 moves to day 29 in shorter months. Each result says whether it moved and why. Choose another rule with `leapMonth: 'skip'` and `missingDay: 'next-day' | 'skip'`. When the lunar data ends (lunar 30 November 2050), the list says it stopped there with `stoppedBy: 'outside-calendar-range'`.
