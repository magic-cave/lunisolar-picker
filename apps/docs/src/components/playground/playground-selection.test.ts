import type { DateString } from '@lunisolar-picker/calendar';
import { describe, expect, it } from 'vitest';
import {
  INITIAL_SELECTION,
  rangeOf,
  type Selection,
  selectDay,
  selectRange,
  writeInCalendar,
} from './playground-selection';

const dateString = (value: string): DateString => value as DateString;

const selectionOn = (value: string, extraDays = 0): Selection => ({ day: dateString(value), extraDays });

describe('playground selection', () => {
  it('starts on lunar 1990, leap month 5, day 1', () => {
    expect(INITIAL_SELECTION.day).toBe('1990-06-23[u-ca=dangi]');
  });

  describe('switching the calendar', () => {
    it('keeps the same day as a solar value when lunar is turned off', () => {
      expect(writeInCalendar(INITIAL_SELECTION, false).day).toBe('1990-06-23');
    });

    it('returns to the same lunar value when lunar is turned on again', () => {
      expect(writeInCalendar(writeInCalendar(INITIAL_SELECTION, false), true)).toEqual(INITIAL_SELECTION);
    });

    it('keeps a day the lunar table does not cover as a solar value', () => {
      const beyondTable = selectionOn('2060-01-01');

      expect(writeInCalendar(beyondTable, true)).toEqual(beyondTable);
    });

    it('keeps an empty selection empty', () => {
      const empty: Selection = { day: null, extraDays: 6 };

      expect(writeInCalendar(empty, true)).toEqual(empty);
    });
  });

  describe('switching between one day and a range', () => {
    it('starts the range on the chosen day in the same calendar', () => {
      expect(rangeOf(selectionOn('1990-06-23[u-ca=dangi]', 6))).toEqual({
        start: '1990-06-23[u-ca=dangi]',
        end: '1990-06-29[u-ca=dangi]',
      });
    });

    it('keeps the start of a chosen range as the day and restores the range', () => {
      const range = { start: dateString('2026-10-01'), end: dateString('2026-10-31') };
      const selection = selectRange(INITIAL_SELECTION, range);

      expect(selection.day).toBe('2026-10-01');
      expect(rangeOf(selection)).toEqual(range);
    });

    it('moves the range with the day', () => {
      expect(rangeOf(selectDay(selectionOn('2026-10-01', 2), dateString('2026-12-24')))).toEqual({
        start: '2026-12-24',
        end: '2026-12-26',
      });
    });

    it('ends the range on its first day when the calendar cannot write the last day', () => {
      const lastLunarDay = '2051-01-12[u-ca=dangi]';

      expect(rangeOf(selectionOn(lastLunarDay, 6))).toEqual({ start: lastLunarDay, end: lastLunarDay });
    });

    it('has no range while the selection is empty', () => {
      expect(rangeOf(selectRange(INITIAL_SELECTION, null))).toBeNull();
    });
  });
});
