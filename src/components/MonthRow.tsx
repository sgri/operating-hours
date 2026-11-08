import type { MonthOfOperation } from '../models';

export const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
] as const;

interface MonthRowProps {
  monthNumber: number;
  model?: MonthOfOperation;
}

/** A single table row backed by MonthOfOperation (or an uncalculated month). */
export function MonthRow({ monthNumber, model }: MonthRowProps) {
  const hours = model?.workingHours ?? 0;
  return (
    <tr>
      <th scope="row" className="fw-normal">{MONTH_NAMES[monthNumber - 1]}</th>
      <td className="text-center">{hours === 0 ? '—' : hours}</td>
      <td className="text-center">
        {hours === 0 ? '—' : model!.totalSinceCommissioning}
      </td>
      <td aria-label={`Підпис: ${MONTH_NAMES[monthNumber - 1]}`} />
    </tr>
  );
}
