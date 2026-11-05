import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { HolidayCalendar } from './calendar';

describe('HolidayCalendar', () => {
  afterEach(() => {
    jest.dontMock('./ukraine-holidays-2014-2022.json');
  });

  test('returns a listed weekday holiday', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2014-01-01')).toEqual({
      date: '2014-01-01',
      name: 'Новий рік',
      nonWorking: true,
      isTransferred: false,
      originalDate: '2014-01-01',
    });
  });

  test('keeps weekend holidays and adds a transferred weekday', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2014-03-08')).toMatchObject({
      isTransferred: false,
      originalDate: '2014-03-08',
    });
    expect(calendar.getHoliday('2014-03-10')).toEqual({
      date: '2014-03-10',
      name: 'Міжнародний жіночий день',
      nonWorking: true,
      isTransferred: true,
      originalDate: '2014-03-08',
    });
  });

  test('uses the UTC date of Date inputs', () => {
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday(new Date('2013-12-31T23:30:00-02:00')))
      .toEqual(calendar.getHoliday('2014-01-01'));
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
    jest.doMock('./ukraine-holidays-2014-2022.json', () => [
      { date: '2024-01-07', name: 'Sunday', nonWorking: true },
      { date: '2024-01-08', name: 'Monday', nonWorking: true },
      { date: '2024-01-06', name: 'Saturday', nonWorking: true },
      { date: '2024-01-09', name: 'Working day', nonWorking: false },
    ]);
    const calendar = new HolidayCalendar();

    expect(calendar.getHoliday('2024-01-08')).toMatchObject({ name: 'Monday', isTransferred: false });
    expect(calendar.getHoliday('2024-01-09')).toMatchObject({
      name: 'Saturday', isTransferred: true, originalDate: '2024-01-06',
    });
    expect(calendar.getHoliday('2024-01-10')).toMatchObject({
      name: 'Sunday', isTransferred: true, originalDate: '2024-01-07',
    });
  });
});