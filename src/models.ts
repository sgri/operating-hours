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

export class MonthOfOperation {
    readonly year: number;
    readonly month: number;
    readonly days: readonly DayInfo[];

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

    get workingDays(): number {
        return this.days.filter(day => day.isWorkingDay()).length;
    }

    get workingHours(): number {
        return this.workingDays * 8;
    }

    static calculate(commissioningDate: PlainDate, today: PlainDate): MonthOfOperation[] {
        const months: MonthOfOperation[] = [];
        const preWar = new PreWarWorkingDayStrategy();
        const war = new WarWorkingDayStrategy();
        const cutoff = PlainDate.from('2022-02-24');

        for (let startOfMonth = commissioningDate.with({day: 1}).with({month : 1});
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
                    PlainDate.compare(day, commissioningDate) <= 0,
                ));
            }
            months.push(new MonthOfOperation(startOfMonth.year, startOfMonth.month, days));
        }
        return months;
    }
}
