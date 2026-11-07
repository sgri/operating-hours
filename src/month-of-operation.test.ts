import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { MonthOfOperation } from './models';

describe('MonthOfOperation model', () => {
    test('calculates working dates across the wartime transition and includes a completed current month', () => {
        const months = MonthOfOperation.calculate(
            Temporal.PlainDate.from('2022-02-21'), Temporal.PlainDate.from('2022-03-31'),
        );

        expect(months.map(month => [month.year, month.month])).toEqual([[2022, 2], [2022, 3]]);
        expect(months[0].days.map(day => day.toString())).toEqual([
            '2022-02-22', '2022-02-23', '2022-02-24', '2022-02-25', '2022-02-26', '2022-02-28',
        ]);
        expect(months[1].days.some(day => day.toString() === '2022-03-08')).toBe(true);
        expect(months[1].days).toHaveLength(27);
    });

    test('excludes incomplete months and ignores dates on or before commissioning', () => {
        expect(MonthOfOperation.calculate(
            Temporal.PlainDate.from('2024-02-01'), Temporal.PlainDate.from('2024-02-28'),
        )).toEqual([]);
        expect(MonthOfOperation.calculate(
            Temporal.PlainDate.from('2024-03-01'), Temporal.PlainDate.from('2024-02-29'),
        )).toEqual([]);
        const months = MonthOfOperation.calculate(
            Temporal.PlainDate.from('2024-02-29'), Temporal.PlainDate.from('2024-02-29'),
        );
        expect(months).toHaveLength(1);
        expect(months[0].days).toEqual([]);
    });

    test('applies pre-war holidays and handles a year boundary', () => {
        const months = MonthOfOperation.calculate(
            Temporal.PlainDate.from('2021-12-30'), Temporal.PlainDate.from('2022-01-31'),
        );
        expect(months.map(month => [month.year, month.month])).toEqual([[2021, 12], [2022, 1]]);
        expect(months[1].days.some(day => day.toString() === '2022-01-07')).toBe(false);
        expect(months[1].days.some(day => day.toString() === '2022-01-08')).toBe(false);
    });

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