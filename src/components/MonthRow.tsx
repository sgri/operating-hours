import type { MonthOfOperation } from '../models';
import type { Temporal } from '@js-temporal/polyfill';

export const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
] as const;

interface MonthRowProps {
  monthNumber: number;
  model: MonthOfOperation;
  today: Temporal.PlainDate;
}

export function UncalculatedMonthRow({ monthNumber }: { monthNumber: number }) {
  return (
    <tr>
      <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
      <td className="text-center"></td>
      <td className="text-center"></td>
    </tr>
  );
}

/** A single table row backed by MonthOfOperation. */
export function MonthRow({ monthNumber, model, today }: MonthRowProps) {
  const hours = model.workingHours;
  const completed = model.completed(today);
  const workingDays = model.workingDays;
  const dayForm = new Intl.PluralRules('uk').select(workingDays);
  return (
    <tr>
      <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
      <td className="text-center">
        {completed && hours > 0 ? (
          <details className="month-calendar">
            <summary aria-label={`Календар: ${MONTH_NAMES[monthNumber - 1]} ${model.year}, годин: ${hours}`}
                     title={`${workingDays} ${dayForm === 'one' ? 'робочий день' : dayForm === 'few' ? 'робочі дні' : 'робочих днів'}`}>
              {hours}
            </summary>
            <div className="month-calendar-grid" aria-label={`${MONTH_NAMES[monthNumber - 1]} ${model.year}`}>
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(day => <strong key={day}>{day}</strong>)}
              {Array.from({ length: (model.days[0]?.date.with({ day: 1 }).dayOfWeek ?? 1) - 1 }, (_, index) =>
                <span key={`empty-${index}`} aria-hidden="true" />
              )}
              {model.days.map(day => (
                <span key={day.date.toString()} className={day.isCommissioningDate ? 'month-calendar-commissioning' : day.isWorkingDay() ? 'month-calendar-working' : undefined}
                      aria-label={`${day.date.toString()} ${day.isWorkingDay() ? 'робочий день' : 'неробочий день'}`}>
                  {day.date.day}
                </span>
              ))}
            </div>
          </details>
        ) : completed ? (hours === 0 ? '—' : hours) : null}
      </td>
      <td className="text-center">
        {completed ? (hours === 0 ? '—' : model.totalSinceCommissioning) : null}
      </td>
    </tr>
  );
}
