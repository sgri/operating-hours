import { Temporal } from "@js-temporal/polyfill";
import PlainDate = Temporal.PlainDate;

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
}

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