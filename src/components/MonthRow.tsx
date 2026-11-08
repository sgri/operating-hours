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
    monthNumber: number;
    model: MonthOfOperation;
    today: Temporal.PlainDate;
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
export function MonthRow({monthNumber, model, today}: MonthRowProps) {
    const hours = model.workingHours;
    const completed = model.completed(today);
    const workingDays = model.workingDays;
    const incompletedMonthTooltip = completed ? undefined : `Місяць ще не закінчився`;
    const dayForm = new Intl.PluralRules('uk').select(workingDays);
    return (
        <tr>
            <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
            <td className="text-center" title={incompletedMonthTooltip}>
                {completed && hours > 0 ? (
                    <details className="month-calendar">
                        <summary aria-label={`Календар: ${MONTH_NAMES[monthNumber - 1]} ${model.year}, годин: ${hours}`}
                                 title={`${workingDays} ${dayForm === 'one' ? 'робочий день' : dayForm === 'few' ? 'робочі дні' : 'робочих днів'}`}>
                            {hours}
                        </summary>
                        <div className="month-calendar-grid"
                             aria-label={`${MONTH_NAMES[monthNumber - 1]} ${model.year}`}>
                            {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(day => <strong key={day}>{day}</strong>)}
                            {Array.from({length: (model.days[0]?.date.with({day: 1}).dayOfWeek ?? 1) - 1}, (_, index) =>
                                <span key={`empty-${index}`} aria-hidden="true"/>
                            )}
                            {model.days.map(day => (
                                <span key={day.date.toString()}
                                      className={day.isCommissioningDate ? 'month-calendar-commissioning' : day.isWorkingDay() ? 'month-calendar-working' : undefined}
                                      aria-label={`${day.date.toString()} ${day.isWorkingDay() ? 'робочий день' : 'неробочий день'}`}
                                      title={day.isCommissioningDate ? "Дата введення в експлуатацію" : dayTooltip(day)}>
                  {day.date.day}
                </span>
                            ))}
                        </div>
                    </details>
                ) : completed ? (hours === 0 ? '—' : hours) : null}
            </td>
            <td className="text-center" title={incompletedMonthTooltip}>
                {completed ? (hours === 0 ? '—' : model.totalSinceCommissioning) : null}
            </td>
        </tr>
    );
}
