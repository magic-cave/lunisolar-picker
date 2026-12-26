# @lunisolar-picker/core

[![npm](https://img.shields.io/npm/v/@lunisolar-picker/core)](https://www.npmjs.com/package/@lunisolar-picker/core)

Framework-agnostic state for lunisolar-picker: pure reducers and small stores for navigation, single and range selection, segmented fields, wheels and time, plus constraints, month grids, gesture math and locales. No DOM access.

```sh
pnpm add @lunisolar-picker/react @lunisolar-picker/core @lunisolar-picker/calendar @lunisolar-picker/theme
```

```ts
import { validateRange } from '@lunisolar-picker/core';

validateRange({ start: '2026-10-01', end: '2026-12-31' }, { maxDays: 60 });
// { isValid: false, reasons: ['range-too-long'], ignoredInputs: [] }
```

Locales: `@lunisolar-picker/core/locales/en`, `/ko` and `/ja`. Add your own with `defineLocale`.

For dates in a month that also has a leap month, `leapMonthTwinOf` from `@lunisolar-picker/core/guidance` finds the same day in the other month. `explainInvalidDate` from the same entry says why typed numbers are not a usable date (no such leap month, past the end of the month, before `min` or after `max`) and which day is nearest.

Most apps use this package through `@lunisolar-picker/react`.

## Links

- [Documentation](https://lunisolar.magic-cave.com/)
- [Repository](https://github.com/magic-cave/lunisolar-picker) · [Issues](https://github.com/magic-cave/lunisolar-picker/issues)
- [Changelog](https://github.com/magic-cave/lunisolar-picker/blob/main/packages/core/CHANGELOG.md)

## License

MIT
