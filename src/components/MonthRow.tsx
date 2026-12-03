import type {DayInfo, MonthOfOperation} from '../models';
import type {Temporal} from '@js-temporal/polyfill';

export const MONTH_NAMES = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
] as const;

function dayTooltip(day: DayInfo): string | undefined {
    if (day.outOfRange) {
        return undefined;
    }
    const reasons: string[] = [];
    if (day.becauseWeekend) {
        const weekday = day.date.toLocaleString('uk', {weekday: 'long'});
        reasons.push(weekday[0].toLocaleUpperCase('uk') + weekday.slice(1));
    }
    if (day.holidayInfo) {
        const holiday = day.holidayInfo;
        reasons.push(holiday.isTransferred
            ? `${holiday.name} перенесено з ${holiday.originalDate.toLocaleString('uk', {
                day: 'numeric',
                month: 'long'
            })}`
            : holiday.name);
    }
    return reasons.length ? reasons.join(', ') : undefined;
}

interface MonthRowProps {
    model: MonthOfOperation;
    today: Temporal.PlainDate;
    onToggleDay?: (date: Temporal.PlainDate) => void;
    open?: boolean;
    onToggleCalendar?: (open: boolean) => void;
}

export function UncalculatedMonthRow({monthNumber, year, today}: { monthNumber: number; year: number; today: Temporal.PlainDate }) {
    const tooltip = year > today.year || (year === today.year && monthNumber >= today.month)
        ? 'Місяць ще не закінчився' : undefined;
    return (
        <tr>
            <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
            <td className="text-center" title={tooltip}></td>
            <td className="text-center" title={tooltip}></td>
        </tr>
    );
}

/** A single table row backed by MonthOfOperation. */
export function MonthRow({model, today, onToggleDay, open, onToggleCalendar}: MonthRowProps) {
    const hours = model.workingHours;
    const workingDays = model.workingDays;
    const dayForm = new Intl.PluralRules('uk').select(workingDays);
    return (
        <tr>
            <th scope="row" className="fw-normal">{MONTH_NAMES[model.month - 1]}</th>
            <td className="text-center">
                {hours > 0 ? (
                    <details className="month-calendar" open={open}
                             onToggle={event => onToggleCalendar?.(event.currentTarget.open)}>
                        <summary aria-label={`Календар: ${MONTH_NAMES[model.month - 1]} ${model.year}, годин: ${hours}`}
                                 title={`${workingDays} ${dayForm === 'one' ? 'робочий день' : dayForm === 'few' ? 'робочі дні' : 'робочих днів'}`}>
                            {hours === 0 ? '—' : hours}
                        </summary>
                        <div className="month-calendar-grid"
                             aria-label={`${MONTH_NAMES[model.month - 1]} ${model.year}`}>
                            {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(day => <strong key={day}>{day}</strong>)}
                            {Array.from({length: (model.days[0]?.date.with({day: 1}).dayOfWeek ?? 1) - 1}, (_, index) =>
                                <span key={`empty-${index}`} aria-hidden="true"/>
                            )}
                            {model.days.map(day => (
                                <button type="button" key={day.date.toString()}
                                      className={day.isWorkingDay() ? 'month-calendar-working' : undefined}
                                      aria-label={`${day.date.toString()} ${day.isWorkingDay() ? 'робочий день' : 'неробочий день'}`}
                                      aria-pressed={day.isWorkingDay()}
                                      disabled={day.date.toString() > today.toString()}
                                      onClick={() => onToggleDay?.(day.date)}
                                      title={dayTooltip(day)}>
                  {day.date.day}
                </button>
                            ))}
                        </div>
                    </details>
                ) : '—'}
            </td>
            <td className="text-center">
                {model.totalSinceCommissioning === 0 ? '—' : model.totalSinceCommissioning}
            </td>
        </tr>
    );
}
