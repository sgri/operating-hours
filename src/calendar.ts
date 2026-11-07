import { Temporal } from "@js-temporal/polyfill";
import records = require('./ukraine-holidays-2014-2022.json');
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

export class HolidayCalendar {
  private readonly holidays: Map<string, HolidayInfo> = new Map();

  constructor() {
    const holidays = records.filter(record => record.nonWorking)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (const holiday of holidays) {
      const date = PlainDate.from(holiday.date);
      this.holidays.set(holiday.date, {
        ...holiday,
        date,
        isTransferred: false,
        originalDate: date,
      });
    }

    const transferredDates = new Set<string>();
    for (const holiday of holidays) {
      const date = new Date(`${holiday.date}T00:00:00Z`);
      if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) continue;
      if (transferredDates.has(holiday.date)) continue;
      transferredDates.add(holiday.date);

      do {
        date.setUTCDate(date.getUTCDate() + 1);
      } while (date.getUTCDay() === 0 || date.getUTCDay() === 6 ||
        this.holidays.has(date.toISOString().slice(0, 10)));

      const transferredDate = date.toISOString().slice(0, 10);
      this.holidays.set(transferredDate, {
        ...holiday,
        date: PlainDate.from(transferredDate),
        isTransferred: true,
        originalDate: PlainDate.from(holiday.date),
      });
    }
  }

  /** Looks up a UTC calendar date; weekends without a listed holiday return null. */
  getHoliday(date: PlainDate | string): HolidayInfo | null {
    const key : string = date instanceof PlainDate ? date.toString() : date;
    const holiday = this.holidays.get(key);
    return holiday ? { ...holiday } : null;
  }
}