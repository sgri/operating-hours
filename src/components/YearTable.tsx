import type { ReactNode } from 'react';
import type { YearOfOperation } from '../models';

interface YearTableProps {
  model: YearOfOperation;
  children: ReactNode;
}

/** The MonthRow components are supplied through children. */
export function YearTable({ model, children }: YearTableProps) {
  const total = model.totalHours;
  return (
    <section className="mb-4" aria-label={`Рік ${model.year}`}>
      <h2 className="h5 text-center mb-2">Рік {model.year}</h2>
      <div className="table-responsive">
        <table className="table table-bordered table-sm align-middle operation-table mb-0">
          <thead className="table-light">
            <tr>
              <th scope="col">Місяць</th>
              <th scope="col">Кількість годин</th>
              <th scope="col">Всього з початку експлуатації</th>
              <th scope="col">Підпис</th>
            </tr>
          </thead>
          <tbody>
            {children}
            <tr className="table-light fw-bold">
              <th scope="row">ВСЬОГО</th>
              <td className="text-center">{total === 0 ? '—' : total}</td>
              <td className="text-center">{model.months.length === 0 || model.totalSinceCommissioning === 0 ? '—' : model.totalSinceCommissioning}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
