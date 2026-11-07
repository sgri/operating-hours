import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { HolidayCalendar, MonthOfOperation } from './calendar';
import { MonthOfOperation as CalendarModelMonthOfOperation } from './calendar-models';

describe('MonthOfOperation', () => {
  test('is exported from the calendar models module', () => {
    expect(CalendarModelMonthOfOperation).toBe(MonthOfOperation);
  });
  test('stores days in the specified month without sharing the input array', () => {
    const days = [Temporal.PlainDate.from('2024-02-29')];
    const operation = new MonthOfOperation(2024, 2, days);
    days.push(Temporal.PlainDate.from('2024-02-01'));

    expect(operation.year).toBe(2024);
    expect(operation.month).toBe(2);
    expect(operation.days).toHaveLength(1);
    expect(Object.isFrozen(operation)).toBe(true);
    expect(Object.isFrozen(operation.days)).toBe(true);
  });

  test('rejects invalid month numbers', () => {
    for (const month of [0, 13, 1.5, NaN, Infinity]) {
      expect(() => new MonthOfOperation(2024, month, [])).toThrow(RangeError);
    }
    expect(new MonthOfOperation(2024, 1, []).month).toBe(1);
    expect(new MonthOfOperation(2024, 12, []).month).toBe(12);
  });

  test('rejects invalid years', () => {
    for (const year of [1.5, NaN, Infinity]) {
      expect(() => new MonthOfOperation(year, 2, [])).toThrow(RangeError);
    }
  });

  test('rejects days outside the specified month', () => {
    expect(() => new MonthOfOperation(2024, 2, [
      Temporal.PlainDate.from('2024-02-29'),
      Temporal.PlainDate.from('2024-03-01'),
    ])).toThrow(RangeError);
  });

  test('rejects days in the same month of another year', () => {
    expect(() => new MonthOfOperation(2024, 2, [
      Temporal.PlainDate.from('2023-02-01'),
    ])).toThrow(RangeError);
  });
});

describe('HolidayCalendar', () => {
  test('returns a listed weekday holiday', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2014-01-01')).toEqual({
      date: Temporal.PlainDate.from('2014-01-01'),
      name: 'Новий рік',
      nonWorking: true,
      isTransferred: false,
      originalDate: Temporal.PlainDate.from('2014-01-01'),
    });
    expect(calendar.getHoliday('2014-01-01')?.date).toBeInstanceOf(Temporal.PlainDate);
    expect(calendar.getHoliday('2014-01-01')?.originalDate.toString()).toBe('2014-01-01');
  });

  test('keeps weekend holidays and adds a transferred weekday', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2014-03-08')).toMatchObject({
      isTransferred: false,
      originalDate: Temporal.PlainDate.from('2014-03-08'),
    });
    expect(calendar.getHoliday('2014-03-10')).toEqual({
      date: Temporal.PlainDate.from('2014-03-10'),
      name: 'Міжнародний жіночий день',
      nonWorking: true,
      isTransferred: true,
      originalDate: Temporal.PlainDate.from('2014-03-08'),
    });
    const transferred = calendar.getHoliday(Temporal.PlainDate.from('2014-03-10'));
    expect(transferred?.date).toBeInstanceOf(Temporal.PlainDate);
    expect(transferred?.date.toString()).toBe('2014-03-10');
    expect(transferred?.originalDate).toBeInstanceOf(Temporal.PlainDate);
    expect(transferred?.originalDate.toString()).toBe('2014-03-08');
  });

  test('returns null for ordinary dates, unlisted weekends and working holidays', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2014-01-02')).toBeNull();
    expect(calendar.getHoliday('2014-01-04')).toBeNull();
    expect(calendar.getHoliday('2022-04-24')).toBeNull();
    expect(calendar.getHoliday('2022-04-25')).toBeNull();
  });

  test('returns a copy so callers cannot change stored holidays', () => {
    const calendar = new HolidayCalendar();
    const holiday = calendar.getHoliday('2014-01-01');

    expect(holiday).not.toBeNull();
    if (holiday) holiday.name = 'Changed';
    expect(calendar.getHoliday('2014-01-01')?.name).toBe('Новий рік');
  });

  test('transfers weekend holidays chronologically past occupied days', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2016-05-02')).toMatchObject({
      name: 'День міжнародної солідарності трудящих', isTransferred: false,
    });
    expect(calendar.getHoliday('2016-05-03')).toMatchObject({
      name: 'Великдень', isTransferred: true, originalDate: Temporal.PlainDate.from('2016-05-01'),
    });
    expect(calendar.getHoliday('2016-05-04')).toBeNull();
  });
});