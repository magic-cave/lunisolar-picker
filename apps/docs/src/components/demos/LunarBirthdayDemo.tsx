import { type DateString, formatDate } from '@lunisolar-picker/calendar';
import { type AnniversaryMoveReason, listAnniversaries } from '@lunisolar-picker/calendar/anniversary';
import { dangi } from '@lunisolar-picker/calendar/dangi';
import { ko } from '@lunisolar-picker/core/locales/ko';
import { useToday } from '@lunisolar-picker/react';
import { DatePicker } from '@lunisolar-picker/react/pickers';
import { useState } from 'react';
import { DemoProvider } from './DemoProvider';

const ISO_DATE_LENGTH = 10;
const LUNAR_CALENDARS = [dangi];
const MOVE_REASON_TEXTS: Record<AnniversaryMoveReason, string> = {
  'no-leap-month': 'No such leap month this year',
  'no-such-day': 'The month has no such day this year',
};
const YEAR_COUNT = 10;

function AnniversaryTable({ birthday }: { readonly birthday: DateString }) {
  const today = formatDate(useToday(undefined, undefined));
  if (!today.isOk) return <p role="status">{today.error}</p>;
  const list = listAnniversaries(birthday, { calendars: LUNAR_CALENDARS, count: YEAR_COUNT, from: today.value });
  if (!list.isOk) return <p role="status">{list.error}</p>;
  const { anniversaries, stoppedBy } = list.value;
  return (
    <>
      <table className="anniversary-table">
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Solar date</th>
            <th scope="col">Moved because</th>
          </tr>
        </thead>
        <tbody>
          {anniversaries.map(({ moveReasons, value, year }) => (
            <tr key={value}>
              <td>{year}</td>
              <td>{value.slice(0, ISO_DATE_LENGTH)}</td>
              <td>{moveReasons.map((reason) => MOVE_REASON_TEXTS[reason]).join('. ') || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {stoppedBy && <p role="status">The lunar data ends here: {stoppedBy}</p>}
    </>
  );
}

export function LunarBirthdayDemo() {
  const [birthday, setBirthday] = useState<DateString | null>('1990-06-23[u-ca=dangi]' as DateString);
  return (
    <DemoProvider locale={ko} calendars={LUNAR_CALENDARS}>
      <DatePicker aria-label="생년월일" value={birthday} onValueChange={(next) => setBirthday(next)} />
      {birthday && <AnniversaryTable birthday={birthday} />}
    </DemoProvider>
  );
}
