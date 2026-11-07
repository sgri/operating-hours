import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { PreWarWorkingDayStrategy } from './calendar';
import { WorkingDayStrategy } from './calendar-models';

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