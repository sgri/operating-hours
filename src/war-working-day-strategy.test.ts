import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { WarWorkingDayStrategy, WorkingDayStrategy } from './models';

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