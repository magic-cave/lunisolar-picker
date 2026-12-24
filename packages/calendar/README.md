# @lunisolar-picker/calendar

[![npm](https://img.shields.io/npm/v/@lunisolar-picker/calendar)](https://www.npmjs.com/package/@lunisolar-picker/calendar)

Plain-date values and calendar systems for lunisolar-picker. No runtime dependencies; works on servers and in browsers.

```sh
pnpm add @lunisolar-picker/calendar
```

```ts
import { epochDayOf, formatDate, isSameDay, parseDate } from '@lunisolar-picker/calendar';
import { dangi } from '@lunisolar-picker/calendar/dangi';

parseDate('2026-10-14');
// { isOk: true, value: { year: 2026, monthCode: 'M10', day: 14, calendar: 'gregory', … } }
parseDate('1990-06-23[u-ca=dangi]', { calendars: [dangi] });
// { isOk: true, value: { year: 1990, monthCode: 'M05L', day: 1, calendar: 'dangi', … } }
formatDate(epochDayOf('2026-10-14'), dangi);
// { isOk: true, value: '2026-10-14[u-ca=dangi]' }
isSameDay('2026-10-14', '2026-10-14[u-ca=dangi]'); // true
```

To find the solar day of a stored lunar birthday in the coming years, use the `anniversary` entry. It moves a leap month birthday to the regular month in years without that leap month, and day 30 to day 29 in shorter months, and says why it moved. You can choose the next day or skip those years instead. See [Lunar birthdays](https://lunisolar.magic-cave.com/guides/lunar-birthdays/). _Added in 0.5.0._

```ts
import { listAnniversaries, nextAnniversary } from '@lunisolar-picker/calendar/anniversary';
import { dangi } from '@lunisolar-picker/calendar/dangi';

nextAnniversary('1990-06-23[u-ca=dangi]', { calendars: [dangi], from: '2026-12-23' });
// { isOk: true, value: { value: '2027-06-05[u-ca=dangi]', year: 2027, moveReasons: ['no-leap-month'] } }
listAnniversaries('1990-06-23[u-ca=dangi]', { calendars: [dangi], from: '2026-12-23', count: 10 });
// { isOk: true, value: { anniversaries: [ … ], stoppedBy: null } }
```

- `gregory`: proleptic Gregorian, years 1–9999.
- `dangi` (separate entry): Korean lunisolar calendar from KASI data, lunar 1900-01-01 to 2050-11-30 (solar 1900-01-31 to 2051-01-12).
- Values: `DateString`, `TimeString`, `MonthString` and `DateRangeValue`, with strict parse and format functions that return a `Result` instead of throwing.

## Links

- [Documentation](https://lunisolar.magic-cave.com/)
- [Repository](https://github.com/magic-cave/lunisolar-picker) · [Issues](https://github.com/magic-cave/lunisolar-picker/issues)
- [Changelog](https://github.com/magic-cave/lunisolar-picker/blob/main/packages/calendar/CHANGELOG.md)

## License

MIT
