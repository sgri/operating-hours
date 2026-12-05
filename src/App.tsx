import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { MonthOfOperation, OperatingHoursCalculationParams, YearOfOperation } from './models';
import { MonthRow, UncalculatedMonthRow } from './components/MonthRow';
import { YearTable } from './components/YearTable';

// 3000 microseconds = 3 milliseconds (browser timer granularity may vary).
const LOADING_DELAY_MS = 3;

/** Local calendar date (not UTC): avoids an off-by-one day near midnight. */
function localToday(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function App() {
  const [operationStartDate, setOperationStartDate] = useState('');
  const [today, setToday] = useState(localToday);
  const [previousOperatingHours, setPreviousOperatingHours] = useState('0');
  const [previousYearOperatingHours, setPreviousYearOperatingHours] = useState('0');
  const [years, setYears] = useState<YearOfOperation[]>([]);
  const [openCalendars, setOpenCalendars] = useState<Set<string>>(new Set());
  const [calculationDate, setCalculationDate] = useState<Temporal.PlainDate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timer.current !== null) clearTimeout(timer.current);
    setYears([]); // Every click removes previous tables immediately.
    setOpenCalendars(new Set());
    setError('');
    setLoading(true);

    timer.current = setTimeout(() => {
      timer.current = null;
      try {
        if (!operationStartDate || !today) throw new Error('Вкажіть обидві дати.');
        const hours = Number(previousOperatingHours);
        if (!previousOperatingHours || !Number.isFinite(hours) || hours < 0) {
          throw new Error('Напрацьовано повинно бути невід’ємним числом.');
        }
        const yearHours = Number(previousYearOperatingHours);
        if (!previousYearOperatingHours || !Number.isInteger(yearHours) || yearHours < 0 || yearHours > hours) {
          throw new Error('Напрацьовано за рік повинно бути невід’ємним цілим числом і не перевищувати загальне попереднє Напрацьовано.');
        }
        const commissioning = Temporal.PlainDate.from(operationStartDate);
        const endDate = Temporal.PlainDate.from(today);
        if (Temporal.PlainDate.compare(commissioning, endDate) > 0) {
          throw new Error('Дата початку експлуатації не може бути пізнішою за дату кінця експлуатації.');
        }
        // Required entry point: use the existing YearOfOperation.calculate().
        setYears(YearOfOperation.calculate(new OperatingHoursCalculationParams(commissioning, endDate, hours, yearHours)));
        setCalculationDate(endDate);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Помилка розрахунку.');
      } finally {
        setLoading(false);
      }
    }, LOADING_DELAY_MS);
  }

  const calendarKeys = years.flatMap(year => year.months.filter(month => month.workingHours > 0)
    .map(month => `${month.year}-${month.month}`));
  const allCalendarsOpen = calendarKeys.length > 0 && calendarKeys.every(key => openCalendars.has(key));

  return (
    <main className={`container-fluid py-4 ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      <h1 className="h3 mb-4">Розрахунок напрацювання обладнання <small className="text-muted">{document.querySelector<HTMLMetaElement>('meta[name="application-version"]')?.content}</small></h1>
      <form onSubmit={calculate} className="row g-3 align-items-end mb-4">
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="operationStartDate" title="Якщо припадає на вихідний або свято, то розрахунок починається з наступного робочого дня">Дата початку експлуатації (включно)</label>
          <input className="form-control" type="date" id="operationStartDate"
                 min="2014-01-01" value={operationStartDate} onChange={e => setOperationStartDate(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="today">Дата кінця експлуатації (включно)</label>
          <input className="form-control" type="date" id="today"
                 value={today} onChange={e => setToday(e.target.value)} required />
        </div>
        <div className="w-100" />
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="previousOperatingHours" title="Використовується для врахування раніше заповнених годин в формулярі при розрахунку">Напрацьовано з моменту введення виробу в екплуатацію до дати початку експлуатації, годин</label>
          <input className="form-control" type="number" id="previousOperatingHours" min="0" step="any"
                 value={previousOperatingHours} onChange={e => setPreviousOperatingHours(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="previousYearOperatingHours" title="Використовується для врахування раніше заповнених годин в формулярі при розрахунку">З них напрацьовано за {operationStartDate ? operationStartDate.slice(0, 4) : ''} рік до дати початку експлуатації, годин</label>
          <input className="form-control" type="number" id="previousYearOperatingHours" min="0" max={previousOperatingHours} step="1"
                 value={previousYearOperatingHours} onChange={e => setPreviousYearOperatingHours(e.target.value)} required />
        </div>
        <div className="w-100" />
        <div className="col-12 col-md-3">
          <button className="btn btn-primary w-100" disabled={loading} type="submit">
            {loading ? 'Розрахунок…' : 'Розрахувати'}
          </button>
        </div>
        <div className="col-12 col-md-3">
          <button className="btn btn-primary w-100" type="button" disabled={loading || calendarKeys.length === 0}
                  onClick={() => setOpenCalendars(new Set(allCalendarsOpen ? [] : calendarKeys))}>
            {allCalendarsOpen ? 'Згорнути' : 'Розгорнути'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="year-tables">
        {calculationDate && years.map(year => {
          const months = new Map<number, MonthOfOperation>(year.months.map(month => [month.month, month]));
          return (
            <YearTable key={year.year} model={year} today={calculationDate}>
              {Array.from({ length: 12 }, (_, index) => {
                const model = months.get(index + 1);
                return model
                  ? <MonthRow key={index + 1} model={model} today={calculationDate}
                              open={openCalendars.has(`${model.year}-${model.month}`)}
                              onToggleCalendar={open => setOpenCalendars(current => {
                                const next = new Set(current);
                                const key = `${model.year}-${model.month}`;
                                if (open) next.add(key); else next.delete(key);
                                return next;
                              })}
                              onToggleDay={date => setYears(current => YearOfOperation.toggleDay(current, date))} />
                  : <UncalculatedMonthRow key={index + 1} monthNumber={index + 1} year={year.year} today={calculationDate} />;
              })}
            </YearTable>
          );
        })}
      </div>
    </main>
  );
}
