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

export interface WorkingDayStrategy {
  isWorkingDay(date: PlainDate): boolean;
}

export class PreWarWorkingDayStrategy implements WorkingDayStrategy {
  constructor(private readonly holidays: Holidays = new Holidays()) {
  }

  isWorkingDay(date: PlainDate): boolean {
    if (PlainDate.compare(date, '2024-02-24') >= 0) {
      throw new RangeError('Date must be before 2024-02-24');
    }
    return date.dayOfWeek !== 6 && date.dayOfWeek !== 7 && this.holidays.getHoliday(date) === null;
  }
}

export class WarWorkingDayStrategy implements WorkingDayStrategy {
  isWorkingDay(date: PlainDate): boolean {
    if (PlainDate.compare(date, '2022-02-24') < 0) {
      throw new RangeError('Date must be on or after 2022-02-24');
    }
    return date.dayOfWeek !== 7;
  }
}

export class MonthOfOperation {
  readonly year: number;
  readonly month: number;
  readonly days: readonly PlainDate[];

  constructor(year: number, month: number, days: readonly PlainDate[]) {
    if (!Number.isInteger(year)) {
      throw new RangeError('Year must be an integer');
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new RangeError('Month must be an integer from 1 to 12');
    }
    if (days.some(day => day.year !== year || day.month !== month)) {
      throw new RangeError('Each day must be within the specified year and month');
    }

    this.year = year;
    this.month = month;
    this.days = Object.freeze([...days]);
    Object.freeze(this);
  }

  static calculate(commissioningDate: PlainDate, today: PlainDate): MonthOfOperation[] {
    const months: MonthOfOperation[] = [];
    const preWar = new PreWarWorkingDayStrategy();
    const war = new WarWorkingDayStrategy();
    const cutoff = PlainDate.from('2022-02-24');

    for (let month = commissioningDate.with({day: 1});
         PlainDate.compare(month.add({months: 1}).subtract({days: 1}), today) <= 0;
         month = month.add({months: 1})) {
      const days: PlainDate[] = [];
      const end = month.add({months: 1});
      for (let day = month; PlainDate.compare(day, end) < 0; day = day.add({days: 1})) {
        if (PlainDate.compare(day, commissioningDate) <= 0) continue;
        const strategy = PlainDate.compare(day, cutoff) < 0 ? preWar : war;
        if (strategy.isWorkingDay(day)) days.push(day);
      }
      months.push(new MonthOfOperation(month.year, month.month, days));
    }
    return months;
  }
}
