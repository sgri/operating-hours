import type { ReactNode } from 'react';
import type { Temporal } from '@js-temporal/polyfill';
import type { YearOfOperation } from '../models';

interface YearTableProps {
  model: YearOfOperation;
  children: ReactNode;
  today: Temporal.PlainDate;
}

/** The MonthRow components are supplied through children. */
export function YearTable({ model, children, today }: YearTableProps) {
  const total = model.totalHours;
  const completed = model.year < today.year;
  return (
    <section className="mb-4" aria-label={`Рік ${model.year}`}>
      <div className="table-responsive">
        <table className="table table-bordered table-sm align-middle operation-table mb-0">
          <thead className="table-light">
            <tr>
              <th colSpan={3}><h2 className="h5 text-center mb-2">Рік {model.year}</h2></th>
            </tr>
            <tr>
              <th scope="col">Місяць</th>
              <th scope="col">Кількість годин</th>
              <th scope="col">Всього з початку експлуатації</th>
            </tr>
          </thead>
          <tbody>
            {children}
            <tr className="table-light fw-bold">
              <th scope="row">ВСЬОГО</th>
              <td className="text-center">{completed ? (total === 0 ? '—' : total) : null}</td>
              <td className="text-center">{completed ? (model.months.length === 0 || model.totalSinceCommissioning === 0 ? '—' : model.totalSinceCommissioning) : null}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
