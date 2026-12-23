import {
  type CalendarId,
  type CalendarSystem,
  calendarIdOf,
  type DateString,
  gregory,
} from '@lunisolar-picker/calendar';
import { useState } from 'react';

type CalendarLink = {
  readonly calendarId: CalendarId;
  // Goal: 사용자가 버튼으로 고른 뒤에는 앱의 defaultDisplayCalendar보다 그 선택으로 달력을 엶
  readonly isChosen: boolean;
  readonly value: DateString | null;
};

type LinkedCalendar = Omit<CalendarLink, 'value'> & {
  readonly chooseCalendar: (calendarId: CalendarId) => void;
  // Goal: form reset으로 돌아간 값에서 처음 마운트한 것처럼 다시 시작함
  readonly restartFrom: (value: DateString | null) => void;
};

type LinkedCalendarInput = {
  readonly calendars: readonly CalendarSystem[];
  readonly value: DateString | null;
};

// Goal: 입력 칸의 역법을 picker도 알아, 닫혔다 열리는 달력을 같은 역법으로 열고 달력의 전환을 빈 입력 칸에 전함
// Constraint: 입력 칸과 같은 규칙을 따름. 값이 바뀌면 값의 역법이 되고, 값이 비면 쓰던 역법에 머물고, 앱이 그 역법을 빼면 양력이 됨
export const useLinkedCalendar = ({ calendars, value }: LinkedCalendarInput): LinkedCalendar => {
  const [link, setLink] = useState<CalendarLink>(() => linkStartingAt(value));
  const followedId = value === null || value === link.value ? link.calendarId : calendarIdOf(value);
  const calendarId = calendars.some((calendar) => calendar.id === followedId) ? followedId : gregory.id;
  // Constraint: 렌더 중 상태 갱신이라 React가 입력 칸을 그리기 전에 다시 렌더함 (useValueOnProvidedCalendars와 같은 방식)
  if (value !== link.value || calendarId !== link.calendarId) setLink({ ...link, calendarId, value });
  return {
    calendarId,
    isChosen: link.isChosen,
    chooseCalendar: (chosenId) => setLink((previous) => ({ ...previous, calendarId: chosenId, isChosen: true })),
    restartFrom: (restored) => setLink(linkStartingAt(restored)),
  };
};

const linkStartingAt = (value: DateString | null): CalendarLink => ({
  calendarId: value === null ? gregory.id : calendarIdOf(value),
  isChosen: false,
  value,
});
