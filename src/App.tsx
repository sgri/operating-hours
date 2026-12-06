import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { OperatingHoursCalculationParams, YearOfOperation } from './models';
import { MonthRow } from './components/MonthRow';
import { YearTable } from './components/YearTable';

// 3000 microseconds = 3 milliseconds (browser timer granularity may vary).
const LOADING_DELAY_MS = 3;

export function App() {
  const [startDateStr, setStartDateStr] = useState('');
  const [endDateStr, setEndDateStr] = useState(() => Temporal.Now.plainDateISO().with({ day: 1 }).subtract({ days: 1 }).toString());
  const [hoursPerDay, setHoursPerDay] = useState('8');
  const [previousOperatingHours, setPreviousOperatingHours] = useState('0');
  const [previousYearOperatingHours, setPreviousYearOperatingHours] = useState('0');
  const [years, setYears] = useState<YearOfOperation[]>([]);
  const [openCalendars, setOpenCalendars] = useState<Set<string>>(new Set());
  const [endDate, setEndDate] = useState<Temporal.PlainDate | null>(null);
  const [calculationStartDate, setCalculationStartDate] = useState<Temporal.PlainDate | null>(null);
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
        if (!startDateStr || !endDateStr) throw new Error('Вкажіть обидві дати.');
        const dailyHours = Number(hoursPerDay);
        if (!hoursPerDay || !Number.isFinite(dailyHours) || dailyHours <= 0 || dailyHours > 24) {
          throw new Error('Годин на день повинно бути більше 0 і не більше 24.');
        }
        const hours = Number(previousOperatingHours);
        if (!previousOperatingHours || !Number.isFinite(hours) || hours < 0) {
          throw new Error('Напрацьовано повинно бути невід’ємним числом.');
        }
        const yearHours = Number(previousYearOperatingHours);
        if (!previousYearOperatingHours || !Number.isInteger(yearHours) || yearHours < 0 || yearHours > hours) {
          throw new Error('Напрацьовано за рік повинно бути невід’ємним цілим числом і не перевищувати загальне попереднє Напрацьовано.');
        }
        const commissioning = Temporal.PlainDate.from(startDateStr);
        const endDate = Temporal.PlainDate.from(endDateStr);
        if (Temporal.PlainDate.compare(commissioning, endDate) > 0) {
          throw new Error('Дата початку розрахунку не може бути пізнішою за дату кінця розрахунку.');
        }
        // Required entry point: use the existing YearOfOperation.calculate().
        setYears(YearOfOperation.calculate(new OperatingHoursCalculationParams(commissioning, endDate, hours, yearHours, dailyHours)));
        setEndDate(endDate);
        setCalculationStartDate(commissioning);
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
      <h1 className="h3 mb-4">{document.title} <small className="text-muted">{document.querySelector<HTMLMetaElement>('meta[name="application-version"]')?.content}</small></h1>
      <form onSubmit={calculate} className="row g-3 align-items-end mb-4">
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="operationStartDate" title="Якщо припадає на вихідний або свято, то розрахунок починається з наступного робочого дня">Дата початку розрахунку (включно)</label>
          <input className="form-control" type="date" id="operationStartDate"
                 min="2014-01-01" value={startDateStr} onChange={e => setStartDateStr(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="today">Дата кінця розрахунку (включно)</label>
          <input className="form-control" type="date" id="today"
                 value={endDateStr} onChange={e => setEndDateStr(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="hoursPerDay">Годин на день</label>
          <input className="form-control" type="number" id="hoursPerDay" min="0" max="24" step="any"
                 value={hoursPerDay} onChange={e => setHoursPerDay(e.target.value)} required />
        </div>
        <div className="w-100" />
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="previousOperatingHours" title="Використовується для врахування раніше заповнених годин в формулярі при розрахунку">Напрацьовано з моменту введення виробу в експлуатацію до дати початку розрахунку, годин</label>
          <input className="form-control" type="number" id="previousOperatingHours" min="0" step="any"
                 value={previousOperatingHours} onChange={e => setPreviousOperatingHours(e.target.value)} required />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="previousYearOperatingHours" title="Використовується для врахування раніше заповнених годин в формулярі при розрахунку">З них напрацьовано за {startDateStr ? startDateStr.slice(0, 4) : ''} рік до дати початку розрахунку, годин</label>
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
        {endDate && calculationStartDate && years.map(year => (
            <YearTable key={year.year} model={year} endDate={endDate}>
              {year.months.map(model => (
                  <MonthRow key={model.month} model={model} endDate={endDate} startDate={calculationStartDate}
                            open={openCalendars.has(`${model.year}-${model.month}`)}
                            onToggleCalendar={open => setOpenCalendars(current => {
                                const next = new Set(current);
                                const key = `${model.year}-${model.month}`;
                                if (open) next.add(key); else next.delete(key);
                                return next;
                              })}
                            onToggleDay={date => setYears(current => YearOfOperation.toggleDay(current, date))} />
              ))}
            </YearTable>
        ))}
      </div>
    </main>
  );
}
