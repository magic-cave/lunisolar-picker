import type { CalendarId } from '@lunisolar-picker/calendar';
import { ko } from '@lunisolar-picker/core/locales/ko';
import type { PartName } from '../index';

type EntryToggleName = Extract<PartName, 'calendar-toggle' | 'date-field-calendar-toggle' | 'wheel-calendar-toggle'>;

// Goal: 팝오버가 열리면 입력 칸과 달력에 같은 이름의 버튼이 함께 있으므로 어느 부품의 버튼인지 골라 찾음
export const calendarButtonsIn = (part: EntryToggleName): HTMLButtonElement[] =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(`[data-lsp-part="${part}"] > button`));

export const calendarButtonIn = (part: EntryToggleName, calendarId: CalendarId): HTMLButtonElement => {
  const button = calendarButtonsIn(part).find(({ textContent }) => textContent === ko.calendarNames[calendarId]);
  if (!button) throw new Error(`${part} has no ${calendarId} button`);
  return button;
};

export const pressedCalendarIn = (part: EntryToggleName): string | null | undefined =>
  calendarButtonsIn(part).find((button) => button.getAttribute('aria-pressed') === 'true')?.textContent;
