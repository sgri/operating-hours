import {Temporal} from "@js-temporal/polyfill";
import {Holidays} from "./holidays";
import PlainDate = Temporal.PlainDate;

interface HolidayRecord {
    date: PlainDate;
    name: string;
    nonWorking: boolean;
}

export interface HolidayInfo extends HolidayRecord {
    isTransferred: boolean;
    originalDate: PlainDate;
}

export class DayInfo {
    constructor(
        readonly date: PlainDate,
        readonly holidayInfo: HolidayInfo | null,
        readonly becauseWeekend: boolean,
        readonly outOfRange: boolean,
        readonly invert: boolean = false,
    ) {
    }

    isWorkingDay(): boolean {
        return (this.holidayInfo === null && !this.becauseWeekend && !this.outOfRange) !== this.invert;
    }
}

export interface WorkingDayStrategy {
    getHoliday(date: PlainDate): HolidayInfo | null;

    isWeekend(date: PlainDate): boolean;
}

export class PreWarWorkingDayStrategy implements WorkingDayStrategy {
    constructor(private readonly holidays: Holidays = new Holidays()) {
    }

    getHoliday(date: PlainDate): HolidayInfo | null {
        if (PlainDate.compare(date, '2024-02-24') >= 0) {
            throw new RangeError('Date must be before 2024-02-24');
        }
        return this.holidays.getHoliday(date);
    }

    isWeekend(date: Temporal.PlainDate): boolean {
        return date.dayOfWeek >= 6;
    }

}

export class WarWorkingDayStrategy implements WorkingDayStrategy {
    getHoliday(date: PlainDate): HolidayInfo | null {
        if (PlainDate.compare(date, '2022-02-24') < 0) {
            throw new RangeError('Date must be on or after 2022-02-24');
        }
        return null;
    }

    isWeekend(date: Temporal.PlainDate): boolean {
        return date.dayOfWeek == 7;
    }
}

export class OperatingHoursCalculationParams {
    constructor(readonly startDate: PlainDate, readonly endDate: PlainDate, readonly previousOperatingHours: number = 0,
                readonly previousYearOperatingHours: number = 0, readonly hoursPerDay: number = 8) {
        if (!Number.isFinite(previousOperatingHours) || previousOperatingHours < 0) {
            throw new RangeError('Previous operating hours must be a non-negative finite number');
        }
        if (!Number.isInteger(previousYearOperatingHours) || previousYearOperatingHours < 0 || previousYearOperatingHours > previousOperatingHours) {
            throw new RangeError('Previous year operating hours must be a non-negative integer no greater than previous operating hours');
        }
        if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) {
            throw new RangeError('Hours per day must be greater than zero and at most 24');
        }
    }
}

export class MonthOfOperation {
    readonly year: number;
    readonly month: number;
    readonly days: readonly DayInfo[];
    readonly totalSinceCommissioning: number = 0;

    constructor(year: number, month: number, days: readonly DayInfo[], readonly hoursPerDay: number) {
        if (!Number.isInteger(year)) {
            throw new RangeError('Year must be an integer');
        }
        if (!Number.isInteger(month) || month < 1 || month > 12) {
            throw new RangeError('Month must be an integer from 1 to 12');
        }
        if (days.some(day => day.date.year !== year || day.date.month !== month)) {
            throw new RangeError('Each day must be within the specified year and month');
        }

        this.year = year;
        this.month = month;
        this.days = Object.freeze([...days]);
        Object.freeze(this);
    }

    withTotalSinceCommissioning(totalSinceCommissioning: number): MonthOfOperation {
        return Object.freeze(Object.assign(Object.create(Object.getPrototypeOf(this)), this, {totalSinceCommissioning}));
    }

    includes(date: PlainDate): boolean {
        return !this.isBefore(date) && !this.isAfter(date);
    }

    isBefore(date: PlainDate): boolean {
        return PlainDate.compare(date, PlainDate.from({year: this.year, month: this.month, day: 1})) < 0;
    }

    isAfter(date: PlainDate): boolean {
        return PlainDate.compare(date, PlainDate.from({year: this.year, month: this.month, day: 1}).add({months: 1})) >= 0;
    }

    get workingDays(): number {
        return this.days.filter(day => day.isWorkingDay()).length;
    }

    get workingHours(): number {
        return this.workingDays * this.hoursPerDay;
    }

    static calculate({startDate, endDate, previousOperatingHours, hoursPerDay}: OperatingHoursCalculationParams): MonthOfOperation[] {
        if (PlainDate.compare(startDate, endDate) > 0) {
            throw new RangeError('Commissioning date must be on or before today');
        }
        const months: MonthOfOperation[] = [];
        const preWar = new PreWarWorkingDayStrategy();
        const war = new WarWorkingDayStrategy();
        const cutoff = PlainDate.from('2022-02-24');
        let totalSinceCommissioning:number = previousOperatingHours;
        for (let startOfMonth = startDate.with({day: 1}).with({month : 1});
             startOfMonth.year <= endDate.year;
             startOfMonth = startOfMonth.add({months: 1})) {
            const days: DayInfo[] = [];
            const endOfMonth = startOfMonth.add({months: 1});
            for (let day = startOfMonth; PlainDate.compare(day, endOfMonth) < 0; day = day.add({days: 1})) {
                const strategy: WorkingDayStrategy = PlainDate.compare(day, cutoff) < 0 ? preWar : war;
                days.push(new DayInfo(
                    day,
                    strategy.getHoliday(day),
                    strategy.isWeekend(day),
                    PlainDate.compare(day, startDate) < 0 || PlainDate.compare(day, endDate) > 0,
                ));
            }
            const m = new MonthOfOperation(startOfMonth.year, startOfMonth.month, days, hoursPerDay);
            totalSinceCommissioning += m.workingHours;
            months.push(m.withTotalSinceCommissioning(totalSinceCommissioning));
        }
        return months;
    }
}

export class YearOfOperation {
    readonly year: number;
    readonly months: readonly MonthOfOperation[];

    constructor(year: number, months: readonly MonthOfOperation[], readonly previousYearOperatingHours: number) {
        if (!Number.isInteger(year)) {
            throw new RangeError('Year must be an integer');
        }
        if (!months || months.length !== 12) {
            throw new RangeError('A year must contain 12 months');
        }

        this.year = year;
        this.months = Object.freeze([...months]);
        Object.freeze(this);
    }

    static calculate(params: OperatingHoursCalculationParams): YearOfOperation[] {
        const months = MonthOfOperation.calculate(params);
        const years: YearOfOperation[] = [];
        for (const month of months) {
            if (years.length === 0 || years[years.length - 1].year !== month.year) {
                years.push(new YearOfOperation(month.year, months.filter(candidate => candidate.year === month.year),
                    month.year === params.startDate.year ? params.previousYearOperatingHours : 0));
            }
        }
        return years;
    }

    static toggleDay(years: readonly YearOfOperation[], date: PlainDate): YearOfOperation[] {
        let adjustment = 0;
        return years.map(year => {
            let changed = false;
            const months = year.months.map(month => {
                if (month.year === date.year && month.month === date.month) {
                    const days = month.days.map(day => {
                        if (!day.date.equals(date)) return day;
                        adjustment = day.isWorkingDay() ? -month.hoursPerDay : month.hoursPerDay;
                        return new DayInfo(day.date, day.holidayInfo, day.becauseWeekend, day.outOfRange, !day.invert);
                    });
                    if (adjustment !== 0) {
                        changed = true;
                        return new MonthOfOperation(month.year, month.month, days, month.hoursPerDay)
                            .withTotalSinceCommissioning(month.totalSinceCommissioning + adjustment);
                    }
                }
                if (adjustment === 0) return month;
                changed = true;
                return month.withTotalSinceCommissioning(month.totalSinceCommissioning + adjustment);
            });
            return changed ? new YearOfOperation(year.year, months, year.previousYearOperatingHours) : year;
        });
    }

    get totalHours(): number {
        return this.months.reduce((total, month) => total + month.workingHours, this.previousYearOperatingHours);
    }

    get totalSinceCommissioning(): number {
        return this.months[this.months.length - 1].totalSinceCommissioning;
    }

}
