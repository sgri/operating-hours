import type { MonthOfOperation } from '../models';
import type { Temporal } from '@js-temporal/polyfill';

export const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
] as const;

interface MonthRowProps {
  monthNumber: number;
  model?: MonthOfOperation;
  today: Temporal.PlainDate;
}

/** A single table row backed by MonthOfOperation (or an uncalculated month). */
export function MonthRow({ monthNumber, model, today }: MonthRowProps) {
  const hours = model?.workingHours ?? 0;
  const completed = model?.completed(today) ?? false;
  return (
    <tr>
      <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
      <td className="text-center">{completed ? (hours === 0 ? '—' : hours) : null}</td>
      <td className="text-center">
        {completed ? (hours === 0 ? '—' : model!.totalSinceCommissioning) : null}
      </td>
    </tr>
  );
}
