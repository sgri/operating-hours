import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { HolidayCalendar } from './calendar';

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

    expect(calendar.getHoliday('2022-01-03')).toMatchObject({
      name: 'Новий рік', isTransferred: true, originalDate: Temporal.PlainDate.from('2022-01-01'),
    });
  });
});