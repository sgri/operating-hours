import { Temporal } from "@js-temporal/polyfill";
import records = require('./ukraine-holidays-2014-2022.json');
import { HolidayInfo, WorkingDayStrategy } from './calendar-models';
import PlainDate = Temporal.PlainDate;

export { MonthOfOperation, HolidayInfo, WorkingDayStrategy } from './calendar-models';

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

export class PreWarWorkingDayStrategy implements WorkingDayStrategy {
  constructor(private readonly calendar: HolidayCalendar = new HolidayCalendar()) {}

  isWorkingDay(date: PlainDate): boolean {
    if (PlainDate.compare(date, '2024-02-24') >= 0) {
      throw new RangeError('Date must be before 2024-02-24');
    }
    return date.dayOfWeek !== 6 && date.dayOfWeek !== 7 && this.calendar.getHoliday(date) === null;
  }
}