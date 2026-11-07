import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { HolidayInfo, MonthOfOperation, WorkingDayStrategy } from './models';



describe('calendar model interfaces', () => {
  test('represent holiday dates and working-day strategies with PlainDate', () => {
    const date = Temporal.PlainDate.from('2024-01-01');
    const holiday: HolidayInfo = {
      date, name: 'Holiday', nonWorking: true, isTransferred: false, originalDate: date,
    };
    const strategy: WorkingDayStrategy = {
      isWorkingDay: day => !day.equals(holiday.date),
    };

    expect(strategy.isWorkingDay(date)).toBe(false);
    expect(strategy.isWorkingDay(date.add({ days: 1 }))).toBe(true);
    expect(holiday.originalDate.equals(date)).toBe(true);
  });
});