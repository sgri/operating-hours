import {Temporal} from "@js-temporal/polyfill";
import {HolidayInfo} from './models';
import records = require('./ukraine-holidays-2014-2022.json');
import PlainDate = Temporal.PlainDate;

export { MonthOfOperation, HolidayInfo, WorkingDayStrategy } from './models';

export class Holidays {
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
      let date = PlainDate.from(holiday.date);
      if (date.dayOfWeek < 6) continue;
      if (transferredDates.has(holiday.date)) continue;
      transferredDates.add(holiday.date);

      do {
        date = date.add({ days: 1 });
      } while (date.dayOfWeek >= 6 || this.holidays.has(date.toString()));

      const transferredDate = date.toString();
      this.holidays.set(transferredDate, {
        ...holiday,
        date,
        isTransferred: true,
        originalDate: PlainDate.from(holiday.date),
      });
    }
  }

  /** Looks up a date; without a listed holiday return null. */
  getHoliday(date: PlainDate | string): HolidayInfo | null {
    const key : string = date instanceof PlainDate ? date.toString() : date;
    const holiday = this.holidays.get(key);
    return holiday ? { ...holiday } : null;
  }
}

