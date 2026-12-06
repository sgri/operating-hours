import { describe, expect, test } from '@jest/globals';
import { Temporal } from '@js-temporal/polyfill';
import { DayInfo, MonthOfOperation, OperatingHoursCalculationParams } from './models';

const dayInfo = (date: string): DayInfo =>
    new DayInfo(Temporal.PlainDate.from(date), null, false, false);

describe('MonthOfOperation model', () => {
    test('includes the end date but excludes later days in the final month', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2024-02-01'), Temporal.PlainDate.from('2024-02-15'), 10,
        ));
        const month = months[1];
        expect(month.days[14].isWorkingDay()).toBe(true);
        expect(month.days[15].outOfRange).toBe(true);
        expect(month.workingHours).toBe(104);
        expect(month.totalSinceCommissioning).toBe(114);
    });
    test.each([
        ['2022-01-10', true, '2022-01-10'],
        ['2022-01-15', false, '2022-01-17'],
        ['2022-01-07', false, '2022-01-10'],
    ])('starts on or after %s according to working-day rules', (start, working, firstWorking) => {
        const [month] = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from(start), Temporal.PlainDate.from('2022-02-01'),
        ));
        const startDay = month.days.find(day => day.date.toString() === start)!;
        expect(startDay.outOfRange).toBe(false);
        expect(startDay.isWorkingDay()).toBe(working);
        expect(month.days.find(day => day.isWorkingDay())?.date.toString()).toBe(firstWorking);
    });
    test.each([
        ['2024-01-31', true, false, false],
        ['2024-02-01', false, true, false],
        ['2024-02-29', false, true, false],
        ['2024-03-01', false, false, true],
        ['2023-12-31', true, false, false],
        ['2025-01-01', false, false, true],
    ])('compares February 2024 with %s', (value, before, included, after) => {
        const month = new MonthOfOperation(2024, 2, [], 8);
        const date = Temporal.PlainDate.from(value);
        expect(month.isBefore(date)).toBe(before);
        expect(month.includes(date)).toBe(included);
        expect(month.isAfter(date)).toBe(after);
    });
    test.each([2023, 2024])('matches calendar month lengths in %s', year => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from({year, month: 1, day: 15}),
            Temporal.PlainDate.from({year, month: 12, day: 31}),
        ));

        expect(months).toHaveLength(12);
        months.forEach((month, index) => {
            expect(month.month).toBe(index + 1);
            expect(month.days).toHaveLength(Temporal.PlainDate.from({year, month: index + 1, day: 1}).daysInMonth);
        });
    });

    test('marks dates before the calculation start as out of range', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2022-02-21'), Temporal.PlainDate.from('2022-03-31'),
        ));

        expect(months[0].days.every(day => day.outOfRange)).toBe(true);
        expect(months[1].days.map(day => day.outOfRange)).toEqual([
            ...Array(20).fill(true), ...Array(8).fill(false),
        ]);
        expect(months[2].days.every(day => day.outOfRange === false)).toBe(true);
        expect(months.map(month => month.totalSinceCommissioning)).toEqual([0, 56, ...Array(10).fill(272)]);
    });

    test('carries cumulative working hours across a year boundary', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2023-12-29'), Temporal.PlainDate.from('2024-01-31'),
        ));

        expect(months[11].totalSinceCommissioning).toBe(16);
        expect(months[12].workingHours).toBe(216);
        expect(months[12].totalSinceCommissioning).toBe(232);
    });

    test('includes previous operating hours in cumulative totals across years', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2023-12-29'), Temporal.PlainDate.from('2024-01-31'), 100.5,
        ));

        expect(months[0].totalSinceCommissioning).toBe(100.5);
        expect(months[11].totalSinceCommissioning).toBe(116.5);
        expect(months[12].workingHours).toBe(216);
        expect(months[12].totalSinceCommissioning).toBe(332.5);
    });

    test.each([-1, NaN, Infinity, -Infinity])('rejects invalid previous operating hours %s', hours => {
        expect(() => new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2024-01-01'), Temporal.PlainDate.from('2024-02-01'), hours,
        )).toThrow(RangeError);
    });

    test.each(['2024-02-01', '2024-02-29'])('marks the commissioning boundary on %s', date => {
        const [january, month] = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from(date), Temporal.PlainDate.from('2024-03-01'),
        ));
        expect(january.days.every(day => day.outOfRange)).toBe(true);
        expect(month.days.map(day => day.outOfRange)).toEqual(
            month.days.map(day => day.date.day < Temporal.PlainDate.from(date).day),
        );
    });

    test('includes every date and applies weekend rules across the wartime transition', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2022-02-21'), Temporal.PlainDate.from('2022-03-31'),
        ));

        expect(months.map(month => [month.year, month.month])).toEqual(Array.from({length: 12}, (_, i) => [2022, i + 1]));
        expect(months[1].days.map(day => day.date.day)).toEqual(Array.from({length: 28}, (_, i) => i + 1));
        expect(months[2].days).toHaveLength(31);
        expect(months[1].days[18].becauseWeekend).toBe(true); // pre-war Saturday
        expect(months[1].days[25].becauseWeekend).toBe(false); // wartime Saturday
        expect(months[1].days[26].becauseWeekend).toBe(true); // wartime Sunday
        expect(months[2].days[7].holidayInfo).toBeNull();
    });

    test('includes the final partial month and months before commissioning', () => {
        expect(MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2024-02-01'), Temporal.PlainDate.from('2024-02-28'),
        )).map(month => month.month)).toEqual(Array.from({length: 12}, (_, i) => i + 1));
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2024-02-29'), Temporal.PlainDate.from('2024-03-01'),
        ));
        expect(months.map(month => month.month)).toEqual(Array.from({length: 12}, (_, i) => i + 1));
        expect(months.slice(3).every(month => month.days.every(day => day.outOfRange))).toBe(true);
        expect(months[1].days).toHaveLength(29);
        expect(months[1].days[0].date.toString()).toBe('2024-02-01');
        expect(months[1].days[28].date.toString()).toBe('2024-02-29');
    });

    test('includes a single-day range and respects non-working end dates', () => {
        const working = Temporal.PlainDate.from('2024-02-29');
        const weekend = Temporal.PlainDate.from('2024-03-03');
        expect(MonthOfOperation.calculate(new OperatingHoursCalculationParams(working, working))[1].workingHours).toBe(8);
        expect(MonthOfOperation.calculate(new OperatingHoursCalculationParams(weekend, weekend))[2].workingHours).toBe(0);
    });

    test.each(['2024-03-01'])('rejects commissioning date %s after today', date => {
        expect(() => MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from(date), Temporal.PlainDate.from('2024-02-29'),
        ))).toThrow('Commissioning date must be on or before today');
    });

    test('applies pre-war holidays and handles a year boundary', () => {
        const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2021-12-30'), Temporal.PlainDate.from('2022-01-31'),
        ));
        expect(months.map(month => [month.year, month.month])).toEqual([
            ...Array.from({length: 12}, (_, i) => [2021, i + 1]),
            ...Array.from({length: 12}, (_, i) => [2022, i + 1]),
        ]);
        expect(months.slice(0, 11).every(month => month.days.every(day => day.outOfRange))).toBe(true);
        const january = months[12];
        expect(january.days[6].holidayInfo).toMatchObject({nonWorking: true, isTransferred: false});
        expect(january.days[6].becauseWeekend).toBe(false);
        expect(january.days[7].holidayInfo).toBeNull();
        expect(january.days[7].becauseWeekend).toBe(true);
        expect(january.days[0].holidayInfo).toMatchObject({nonWorking: true, isTransferred: false});
        expect(january.days[0].becauseWeekend).toBe(true);
        expect(january.days[2].holidayInfo).toMatchObject({isTransferred: true});
        expect(january.days[2].holidayInfo?.originalDate.toString()).toBe('2022-01-01');
        expect(january.days[2].becauseWeekend).toBe(false);
    });

    test('identifies working days within the commissioning range', () => {
        const [month] = MonthOfOperation.calculate(new OperatingHoursCalculationParams(
            Temporal.PlainDate.from('2022-01-10'), Temporal.PlainDate.from('2022-01-31'),
        ));

        expect(month.days[3]).toBeInstanceOf(DayInfo);
        expect(month.days[3].outOfRange).toBe(true);
        expect(month.days[3].isWorkingDay()).toBe(false);
        expect(month.days[6].isWorkingDay()).toBe(false); // holiday
        expect(month.days[7].isWorkingDay()).toBe(false); // weekend
        expect(month.days[0].isWorkingDay()).toBe(false); // holiday and weekend
        expect(month.days[10].isWorkingDay()).toBe(true);
    });

    test('preserves the supplied dates and accepts an empty month', () => {
        const dates = [dayInfo('2024-02-01'), dayInfo('2024-02-29')];
        const month = new MonthOfOperation(2024, 2, dates, 8);

        expect(month.days).toEqual(dates);
        expect(month.days).not.toBe(dates);
        expect(month.totalSinceCommissioning).toBe(0);
        expect(new MonthOfOperation(2024, 2, [], 8).days).toEqual([]);
    });

    test('returns an immutable copy with the supplied total', () => {
        const month = new MonthOfOperation(2024, 2, [dayInfo('2024-02-01')], 8);
        const copy = month.withTotalSinceCommissioning(42);
        const updated = copy.withTotalSinceCommissioning(84);

        expect(copy).toBeInstanceOf(MonthOfOperation);
        expect(copy).not.toBe(month);
        expect(copy.days).toEqual(month.days);
        expect(copy.workingHours).toBe(month.workingHours);
        expect(month.totalSinceCommissioning).toBe(0);
        expect(copy.totalSinceCommissioning).toBe(42);
        expect(updated.totalSinceCommissioning).toBe(84);
        expect(Object.isFrozen(copy)).toBe(true);
        expect(Object.isFrozen(copy.days)).toBe(true);
    });

    test('protects its properties and copied days from mutation', () => {
        const dates = [dayInfo('2024-02-01')];
        const month = new MonthOfOperation(2024, 2, dates, 8);
        dates[0] = dayInfo('2024-02-02');

        expect(month.days[0].date.toString()).toBe('2024-02-01');
        expect(Object.isFrozen(month)).toBe(true);
        expect(Object.isFrozen(month.days)).toBe(true);
        expect(() => (month.days as DayInfo[]).push(dates[0])).toThrow(TypeError);
    });

    test.each([1.5, NaN, Infinity, -Infinity])('rejects invalid year %s', year => {
        expect(() => new MonthOfOperation(year, 1, [], 8)).toThrow('Year must be an integer');
    });

    test.each([0, 13, 1.5, NaN, Infinity, -Infinity])('rejects invalid month %s', month => {
        expect(() => new MonthOfOperation(2024, month, [], 8)).toThrow('Month must be an integer from 1 to 12');
    });

    test.each(['2024-01-31', '2024-03-01', '2023-02-01'])('rejects out-of-month date %s', date => {
        expect(() => new MonthOfOperation(2024, 2, [dayInfo(date)], 8))
            .toThrow('Each day must be within the specified year and month');
    });
});