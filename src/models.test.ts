import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { HolidayInfo, MonthOfOperation, PreWarWorkingDayStrategy, WarWorkingDayStrategy, WorkingDayStrategy } from './models';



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

describe('PreWarWorkingDayStrategy', () => {
  const strategy: WorkingDayStrategy = new PreWarWorkingDayStrategy();

  test.each([
    ['2014-01-02', true],
    ['2014-01-04', false],
    ['2014-01-05', false],
    ['2014-01-01', false],
    ['2014-03-08', false],
    ['2014-03-10', false],
    ['2022-02-19', false],
    ['2022-02-20', false],
    ['2022-02-23', true],
    ['2022-02-24', true],
  ])('classifies %s as working: %s', (date, expected) => {
    expect(strategy.isWorkingDay(Temporal.PlainDate.from(date))).toBe(expected);
  });

  test('accepts the day before the cutoff', () => {
    expect(strategy.isWorkingDay(Temporal.PlainDate.from('2024-02-23'))).toBe(true);
  });

  test.each(['2024-02-24', '2024-02-25', '2024-02-26'])('rejects date %s at or after the cutoff', date => {
    expect(() => strategy.isWorkingDay(Temporal.PlainDate.from(date))).toThrow(RangeError);
  });
});

describe('WarWorkingDayStrategy', () => {
  const strategy: WorkingDayStrategy = new WarWorkingDayStrategy();

  test.each([
    ['2022-02-24', true],
    ['2022-02-25', true],
    ['2022-02-26', true],
    ['2022-02-27', false],
    ['2022-02-28', true],
    ['2022-03-01', true],
    ['2022-03-02', true],
    ['2022-03-08', true],
    ['2023-01-01', false],
    ['2024-01-01', true],
  ])('classifies %s as working: %s', (date, expected) => {
    expect(strategy.isWorkingDay(Temporal.PlainDate.from(date))).toBe(expected);
  });

  test.each(['2022-02-23', '2022-02-20'])('rejects date %s before the cutoff', date => {
    expect(() => strategy.isWorkingDay(Temporal.PlainDate.from(date))).toThrow(RangeError);
  });
});