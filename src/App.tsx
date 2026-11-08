import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { MonthOfOperation, YearOfOperation } from './models';
import { MonthRow } from './components/MonthRow';
import { YearTable } from './components/YearTable';

const YEAR_COUNT = 10;
// 3000 microseconds = 3 milliseconds (browser timer granularity may vary).
const LOADING_DELAY_MS = 3;

/** Local calendar date (not UTC): avoids an off-by-one day near midnight. */
function localToday(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function App() {
  const [commissioningDate, setCommissioningDate] = useState('');
  const [today, setToday] = useState(localToday);
  const [years, setYears] = useState<YearOfOperation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timer.current !== null) clearTimeout(timer.current);
    setYears([]); // Every click removes previous tables immediately.
    setError('');
    setLoading(true);

    timer.current = setTimeout(() => {
      timer.current = null;
      try {
        if (!commissioningDate || !today) throw new Error('Вкажіть обидві дати.');
        const commissioning = Temporal.PlainDate.from(commissioningDate);
        const endDate = Temporal.PlainDate.from(today);
        if (Temporal.PlainDate.compare(commissioning, endDate) >= 0) {
          throw new Error('Дата введення в експлуатацію повинна бути ранішою за дату розрахунку.');
        }
        // Required entry point: use the existing YearOfOperation.calculate().
        const calculated = YearOfOperation.calculate(commissioning, endDate);
        const byYear = new Map(calculated.map(year => [year.year, year]));
        const result = Array.from({ length: YEAR_COUNT }, (_, offset) => {
          const year = commissioning.year + offset;
          // Future / uncompleted years have no MonthOfOperation records.
          return byYear.get(year) ?? new YearOfOperation(year, []);
        });
        setYears(result);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Помилка розрахунку.');
      } finally {
        setLoading(false);
      }
    }, LOADING_DELAY_MS);
  }

  return (
    <main className={`container py-4 ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      <h1 className="h3 mb-4">Облік напрацювання обладнання</h1>
      <form onSubmit={calculate} className="row g-3 align-items-end mb-4">
        <div className="col-12 col-md-5">
          <label className="form-label" htmlFor="commissioningDate">Дата введення в експлуатацію</label>
          <input className="form-control" type="date" id="commissioningDate"
                 value={commissioningDate} onChange={e => setCommissioningDate(e.target.value)} required />
        </div>
        <div className="col-12 col-md-4">
          <label className="form-label" htmlFor="today">Дата розрахунку</label>
          <input className="form-control" type="date" id="today"
                 value={today} onChange={e => setToday(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <button className="btn btn-primary w-100" disabled={loading} type="submit">
            {loading ? 'Розрахунок…' : 'Розрахувати'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {years.map(year => {
        const months = new Map<number, MonthOfOperation>(year.months.map(month => [month.month, month]));
        return (
          <YearTable key={year.year} model={year}>
            {Array.from({ length: 12 }, (_, index) =>
              <MonthRow key={index + 1} monthNumber={index + 1} model={months.get(index + 1)} />
            )}
          </YearTable>
        );
      })}
    </main>
  );
}
