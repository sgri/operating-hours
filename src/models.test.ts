import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { PreWarWorkingDayStrategy, WarWorkingDayStrategy, WorkingDayStrategy } from './models';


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
    const day = Temporal.PlainDate.from(date);
    expect(strategy.getHoliday(day) === null && !strategy.isWeekend(day)).toBe(expected);
  });

  test('accepts the day before the cutoff', () => {
    expect(strategy.getHoliday(Temporal.PlainDate.from('2024-02-23'))).toBeNull();
  });

  test('returns transferred holiday information', () => {
    expect(strategy.getHoliday(Temporal.PlainDate.from('2014-03-10'))).toMatchObject({
      date: Temporal.PlainDate.from('2014-03-10'),
      originalDate: Temporal.PlainDate.from('2014-03-08'),
      isTransferred: true,
      nonWorking: true,
    });
  });

  test.each([['2014-01-03', false], ['2014-01-04', true], ['2014-01-05', true]])(
    'classifies %s as weekend: %s', (date, expected) => {
      expect(strategy.isWeekend(Temporal.PlainDate.from(date))).toBe(expected);
    },
  );

  test.each(['2024-02-24', '2024-02-25', '2024-02-26'])('rejects date %s at or after the cutoff', date => {
    expect(() => strategy.getHoliday(Temporal.PlainDate.from(date))).toThrow(RangeError);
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
    const day = Temporal.PlainDate.from(date);
    expect(strategy.getHoliday(day) === null && !strategy.isWeekend(day)).toBe(expected);
  });

  test.each(['2022-02-24', '2022-03-08', '2023-01-01'])('has no holiday on %s', date => {
    expect(strategy.getHoliday(Temporal.PlainDate.from(date))).toBeNull();
  });

  test.each([['2022-02-25', false], ['2022-02-26', false], ['2022-02-27', true]])(
    'classifies %s as weekend: %s', (date, expected) => {
      expect(strategy.isWeekend(Temporal.PlainDate.from(date))).toBe(expected);
    },
  );

  test.each(['2022-02-23', '2022-02-20'])('rejects date %s before the cutoff', date => {
    expect(() => strategy.getHoliday(Temporal.PlainDate.from(date))).toThrow(RangeError);
  });
});