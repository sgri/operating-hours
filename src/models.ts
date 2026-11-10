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
    ) {
    }

    isWorkingDay(): boolean {
        return this.holidayInfo === null && !this.becauseWeekend && !this.outOfRange;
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
    constructor(readonly operationStartDate: PlainDate, readonly today: PlainDate, readonly previousOperatingHours: number = 0,
                readonly previousYearOperatingHours: number = 0) {
        if (!Number.isFinite(previousOperatingHours) || previousOperatingHours < 0) {
            throw new RangeError('Previous operating hours must be a non-negative finite number');
        }
        if (!Number.isInteger(previousYearOperatingHours) || previousYearOperatingHours < 0 || previousYearOperatingHours > previousOperatingHours) {
            throw new RangeError('Previous year operating hours must be a non-negative integer no greater than previous operating hours');
        }
    }
}

export class MonthOfOperation {
    readonly year: number;
    readonly month: number;
    readonly days:
    readonly DayInfo[];
    readonly totalSinceCommissioning: number = 0;

    constructor(year: number, month: number, days: readonly DayInfo[]) {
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

    completed(today: PlainDate): boolean {
        return PlainDate.compare(PlainDate.from({year: this.year, month: this.month, day: 1}), today.with({day: 1})) < 0;
    }

    get workingDays(): number {
        return this.days.filter(day => day.isWorkingDay()).length;
    }

    get workingHours(): number {
        return this.workingDays * 8;
    }

    static calculate({operationStartDate, today, previousOperatingHours}: OperatingHoursCalculationParams): MonthOfOperation[] {
        if (PlainDate.compare(operationStartDate, today) >= 0) {
            throw new RangeError('Commissioning date must be before today');
        }
        const months: MonthOfOperation[] = [];
        const preWar = new PreWarWorkingDayStrategy();
        const war = new WarWorkingDayStrategy();
        const cutoff = PlainDate.from('2022-02-24');
        let totalSinceCommissioning:number = previousOperatingHours;
        for (let startOfMonth = operationStartDate.with({day: 1}).with({month : 1});
             PlainDate.compare(startOfMonth.add({months: 1}).subtract({days: 1}), today) <= 0;
             startOfMonth = startOfMonth.add({months: 1})) {
            const days: DayInfo[] = [];
            const endOfMonth = startOfMonth.add({months: 1});
            for (let day = startOfMonth; PlainDate.compare(day, endOfMonth) < 0; day = day.add({days: 1})) {
                const strategy: WorkingDayStrategy = PlainDate.compare(day, cutoff) < 0 ? preWar : war;
                days.push(new DayInfo(
                    day,
                    strategy.getHoliday(day),
                    strategy.isWeekend(day),
                    PlainDate.compare(day, operationStartDate) < 0,
                ));
            }
            const m = new MonthOfOperation(startOfMonth.year, startOfMonth.month, days);
            totalSinceCommissioning += m.workingHours;
            months.push(m.withTotalSinceCommissioning(totalSinceCommissioning));
        }
        return months;
    }
}

export class YearOfOperation {
    readonly year: number;
    readonly months: readonly MonthOfOperation[];

    constructor(year: number, months: readonly MonthOfOperation[], readonly previousYearOperatingHours: number = 0) {
        if (!Number.isInteger(year)) {
            throw new RangeError('Year must be an integer');
        }
        if (!months) {
            throw new RangeError('No months provided');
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
                    month.year === params.operationStartDate.year ? params.previousYearOperatingHours : 0));
            }
        }
        return years;
    }

    get totalHours(): number {
        return this.months.reduce((total, month) => total + month.workingHours, this.previousYearOperatingHours);
    }

    get totalSinceCommissioning(): number {
        return this.months[this.months.length - 1].totalSinceCommissioning;
    }

}
