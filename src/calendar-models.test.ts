import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { HolidayInfo, MonthOfOperation, WorkingDayStrategy } from './calendar-models';

describe('MonthOfOperation model', () => {
  test('preserves the supplied dates and accepts an empty month', () => {
    const dates = [Temporal.PlainDate.from('2024-02-01'), Temporal.PlainDate.from('2024-02-29')];
    const month = new MonthOfOperation(2024, 2, dates);

    expect(month.days).toEqual(dates);
    expect(month.days).not.toBe(dates);
    expect(new MonthOfOperation(2024, 2, []).days).toEqual([]);
  });

  test('protects its properties and copied days from mutation', () => {
    const dates = [Temporal.PlainDate.from('2024-02-01')];
    const month = new MonthOfOperation(2024, 2, dates);
    dates[0] = Temporal.PlainDate.from('2024-02-02');

    expect(month.days[0].toString()).toBe('2024-02-01');
    expect(Object.isFrozen(month)).toBe(true);
    expect(Object.isFrozen(month.days)).toBe(true);
    expect(() => (month.days as Temporal.PlainDate[]).push(dates[0])).toThrow(TypeError);
  });

  test.each([1.5, NaN, Infinity, -Infinity])('rejects invalid year %s', year => {
    expect(() => new MonthOfOperation(year, 1, [])).toThrow('Year must be an integer');
  });

  test.each([0, 13, 1.5, NaN, Infinity, -Infinity])('rejects invalid month %s', month => {
    expect(() => new MonthOfOperation(2024, month, [])).toThrow('Month must be an integer from 1 to 12');
  });

  test.each(['2024-01-31', '2024-03-01', '2023-02-01'])('rejects out-of-month date %s', date => {
    expect(() => new MonthOfOperation(2024, 2, [Temporal.PlainDate.from(date)]))
      .toThrow('Each day must be within the specified year and month');
  });
});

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