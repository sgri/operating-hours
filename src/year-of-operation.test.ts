import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { MonthOfOperation, OperatingHoursCalculationParams, YearOfOperation } from './models';

describe('YearOfOperation constructor', () => {
    test('rejects an empty list of months', () => {
        expect(() => new YearOfOperation(2024, [], 0)).toThrow(RangeError);
    });
    test.each([1, 11, 13])('rejects a list of %s months', count => {
        expect(() => new YearOfOperation(2024, Array(count).fill(new MonthOfOperation(2024, 1, [], 8)), 0)).toThrow(RangeError);
    });
});

describe('YearOfOperation.calculate', () => {
    test.each([0, -1, 24.01, NaN, Infinity, -Infinity])('rejects invalid hours per day: %s', hours => {
        const date = Temporal.PlainDate.from('2024-01-01');
        expect(() => new OperatingHoursCalculationParams(date, date, 0, 0, hours)).toThrow(RangeError);
    });

    test.each([0.5, 24])('uses %s hours per day in totals and day overrides', hours => {
        const date = Temporal.PlainDate.from('2023-12-29');
        const years = YearOfOperation.calculate(new OperatingHoursCalculationParams(
            date, Temporal.PlainDate.from('2024-01-01'), 100, 40, hours,
        ));
        expect(years[0].months[11].workingHours).toBe(2 * hours);
        expect(years[0].totalHours).toBe(40 + 2 * hours);
        expect(years[1].totalSinceCommissioning).toBe(100 + 3 * hours);
        const updated = YearOfOperation.toggleDay(years, date);
        expect(updated[0].months[11].workingHours).toBe(hours);
        expect(updated[1].totalSinceCommissioning).toBe(100 + 2 * hours);
        expect(YearOfOperation.toggleDay(updated, date)[1].totalSinceCommissioning).toBe(100 + 3 * hours);
    });

    test('includes previous year hours only in the start year without double counting cumulative hours', () => {
        const start = Temporal.PlainDate.from('2023-12-29');
        const today = Temporal.PlainDate.from('2024-02-15');
        const years = YearOfOperation.calculate(new OperatingHoursCalculationParams(start, today, 100, 40));

        expect(years[0].totalHours).toBe(56);
        expect(years[0].totalSinceCommissioning).toBe(116);
        expect(years[1].totalHours).toBe(320);
        expect(years[1].totalSinceCommissioning).toBe(436);
    });

    test.each([-1, 1.5, Infinity, NaN, 101])('rejects invalid previous year hours: %s', hours => {
        const date = Temporal.PlainDate.from('2024-01-01');
        expect(() => new OperatingHoursCalculationParams(date, date.add({days: 1}), 100, hours)).toThrow(RangeError);
    });
    test('groups calculated months by year, including a partial final year', () => {
        const commissioning = Temporal.PlainDate.from('2023-12-29');
        const today = Temporal.PlainDate.from('2024-02-15');
        const params = new OperatingHoursCalculationParams(commissioning, today);
        const months = MonthOfOperation.calculate(params);
        const years = YearOfOperation.calculate(params);

        expect(years.map(year => year.year)).toEqual([2023, 2024]);
        expect(years[0].months).toEqual(months.slice(0, 12));
        expect(years[0].totalHours).toEqual(16);
        expect(years[0].totalSinceCommissioning).toEqual(16);
        expect(years[1].months).toEqual(months.slice(12));
        expect(years[1].months[0].totalSinceCommissioning).toBe(232);
        expect(years[1].totalSinceCommissioning).toBe(336);
        expect(Object.isFrozen(years[0].months)).toBe(true);
    });

    test('preserves all completed months across multiple full years', () => {
        const commissioning = Temporal.PlainDate.from('2023-12-29');
        const today = Temporal.PlainDate.from('2025-01-31');
        const params = new OperatingHoursCalculationParams(commissioning, today);
        const months = MonthOfOperation.calculate(params);
        const years = YearOfOperation.calculate(params);

        expect(years.map(year => year.year)).toEqual([2023, 2024, 2025]);
        expect(years.every(year => year instanceof YearOfOperation)).toBe(true);
        expect(years.map(year => year.months.map(month => month.month))).toEqual([
            Array.from({length: 12}, (_, index) => index + 1),
            Array.from({length: 12}, (_, index) => index + 1),
            Array.from({length: 12}, (_, index) => index + 1),
        ]);
        expect(years.flatMap(year => year.months)).toEqual(months);
        expect(years[1].months[1].days).toHaveLength(29);
        expect(years[2].months[0].totalSinceCommissioning).toBe(
            months.reduce((total, month) => total + month.workingHours, 0),
        );
    });

    test('includes the year when no month has completed', () => {
        const years = YearOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2024-01-01'), Temporal.PlainDate.from('2024-01-02'),
        ));
        expect(years[0].totalHours).toBe(16);
    });

    test('propagates invalid date ranges', () => {
        const date = Temporal.PlainDate.from('2024-01-01');
        expect(() => YearOfOperation.calculate(new OperatingHoursCalculationParams(date.add({days: 1}), date))).toThrow('Commissioning date must be on or before today');
    });
});