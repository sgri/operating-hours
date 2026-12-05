import { describe, expect, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import { Temporal } from '@js-temporal/polyfill';
import { DayInfo, MonthOfOperation, OperatingHoursCalculationParams, YearOfOperation } from '../models';
import { MonthRow, UncalculatedMonthRow } from './MonthRow';
import { YearTable } from './YearTable';

const date = (value: string) => Temporal.PlainDate.from(value);

describe('operation table', () => {
  test('leaves uncalculated months empty but preserves zero-hour completed months', () => {
    expect(renderToStaticMarkup(<UncalculatedMonthRow monthNumber={2} year={2024} today={date('2024-03-01')} />)).toContain('<td class="text-center"></td>');
    expect(renderToStaticMarkup(<MonthRow model={new MonthOfOperation(2024, 1, [])} today={date('2024-03-01')} />)).toContain('—');
  });

  test.each([2, 3])('shows empty cells without tooltips for uncalculated month %s', monthNumber => {
    const html = renderToStaticMarkup(<UncalculatedMonthRow monthNumber={monthNumber} year={2024} today={date('2024-02-15')} />);
    expect(html.match(/<td class="text-center"><\/td>/g)).toHaveLength(2);
    expect(html).not.toContain('title=');
  });

  test('renders a calendar highlighting working days for a completed month', () => {
    const month = MonthOfOperation.calculate(new OperatingHoursCalculationParams(date('2022-01-10'), date('2022-02-01')))[0];
    const html = renderToStaticMarkup(<MonthRow model={month} today={date('2022-02-01')} />);

    expect(html).toContain('<details class="month-calendar">');
    expect(html).toContain('Календар: Січень 2022');
    expect(html).toContain('<button type="button" aria-label="2022-01-07 неробочий день"');
    expect(html).toContain('class="month-calendar-working" aria-label="2022-01-10 робочий день"');
    expect(html).not.toContain('month-calendar-commissioning');
    expect(html).toContain('<button type="button" aria-label="2022-01-16 неробочий день"');
    expect(html).toContain('class="month-calendar-working" aria-label="2022-01-11 робочий день"');
    expect(html).toContain('class="month-calendar-working" aria-label="2022-01-31 робочий день"');
    expect((html.match(/aria-hidden="true"/g) || [])).toHaveLength(5);
  });

  test('renders a calendar in the requested open state', () => {
    const month = MonthOfOperation.calculate(new OperatingHoursCalculationParams(date('2022-01-10'), date('2022-02-01')))[0];
    expect(renderToStaticMarkup(<MonthRow model={month} today={date('2022-02-01')} open />))
      .toContain('<details class="month-calendar" open="">');
    expect(renderToStaticMarkup(<MonthRow model={month} today={date('2022-02-01')} open={false} />))
      .toContain('<details class="month-calendar">');
  });

  test('shows a weekend start date without special highlighting', () => {
    const months = MonthOfOperation.calculate(new OperatingHoursCalculationParams(date('2022-01-15'), date('2022-03-01')));
    const january = renderToStaticMarkup(<MonthRow model={months[0]} today={date('2022-03-01')} />);
    const february = renderToStaticMarkup(<MonthRow model={months[1]} today={date('2022-03-01')} />);

    expect(january).toContain('aria-label="2022-01-15 неробочий день" aria-pressed="false" title="Субота"');
    expect(january).not.toContain('month-calendar-commissioning');
    expect(february).not.toContain('month-calendar-commissioning');
    expect(february).toContain('<th scope="row" class="fw-normal">Лютий</th>');
    expect(february).toContain('Календар: Лютий 2022');
    expect(february).toContain('aria-label="Лютий 2022"');
  });

  test('shows weekend and holiday reasons, including the original date of a transfer', () => {
    const newYear = { date: date('2022-01-01'), name: 'Новий рік', nonWorking: true, isTransferred: false, originalDate: date('2022-01-01') };
    const month = new MonthOfOperation(2022, 1, [
      new DayInfo(date('2022-01-01'), newYear, true, false),
      new DayInfo(date('2022-01-02'), null, true, false),
      new DayInfo(date('2022-01-03'), { ...newYear, date: date('2022-01-03'), isTransferred: true }, false, false),
      new DayInfo(date('2022-01-04'), null, false, false),
      new DayInfo(date('2022-01-05'), null, false, true),
    ]);
    const html = renderToStaticMarkup(<MonthRow model={month} today={date('2022-02-01')} />);

    expect(html).toContain('aria-label="2022-01-01 неробочий день" aria-pressed="false" title="Субота, Новий рік"');
    expect(html).toContain('aria-label="2022-01-02 неробочий день" aria-pressed="false" title="Неділя"');
    expect(html).toContain('aria-label="2022-01-03 неробочий день" aria-pressed="false" title="Новий рік перенесено з 1 січня"');
    expect(html).toContain('aria-label="2022-01-04 робочий день" aria-pressed="true">');
    expect(html).toContain('aria-label="2022-01-05 неробочий день" aria-pressed="false">');
  });

  test('does not render a calendar for an incomplete month', () => {
    const month = new MonthOfOperation(2024, 2, []);
    const html = renderToStaticMarkup(<MonthRow model={month} today={date('2024-02-29')} />);
    expect(html).not.toContain('<details');
  });

  test('shows a dash without a calendar for a zero-hour month and preserves its cumulative total', () => {
    const day = new DayInfo(date('2024-01-01'), null, false, false, true);
    const month = new MonthOfOperation(2024, 1, [day]).withTotalSinceCommissioning(100);
    const html = renderToStaticMarkup(<MonthRow model={month} today={date('2024-02-01')} />);
    expect(html).not.toContain('<details');
    expect(html).toContain('<td class="text-center">—</td>');
    expect(html).toContain('<td class="text-center">100</td>');
  });

  test.each([
    ['2024-11-30', false],
    ['2024-12-01', true],
    ['2024-12-30', true],
    ['2024-12-31', true],
    ['2025-01-01', true],
  ])('shows yearly totals once December is included on %s', (today, completed) => {
    const model = YearOfOperation.calculate(new OperatingHoursCalculationParams(date('2024-01-01'), date(today)))[0];
    const html = renderToStaticMarkup(<YearTable model={model} today={date(today)}>{null}</YearTable>);
    const totals = html.split('<th scope="row">ВСЬОГО</th>')[1];
    if (completed) {
      expect(totals).toContain(`>${model.totalHours}</td>`);
      expect(totals).toContain(`>${model.totalSinceCommissioning}</td>`);
    } else {
      expect(totals).toContain('<td class="text-center" title="Даних за грудень ще немає"></td><td class="text-center" title="Даних за грудень ще немає"></td>');
    }
  });

  test('shows the partial month and disables days after the end date', () => {
    const today = date('2024-02-15');
    const model = MonthOfOperation.calculate(new OperatingHoursCalculationParams(date('2024-02-01'), today))[1];
    const html = renderToStaticMarkup(<MonthRow model={model} today={today} />);
    expect(html).toContain('Календар: Лютий 2024, годин: 104');
    expect(html).toContain('aria-label="2024-02-15 робочий день" aria-pressed="true"');
    expect(html).toContain('aria-label="2024-02-16 неробочий день" aria-pressed="false" disabled=""');
  });
});