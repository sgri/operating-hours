import { describe, expect, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import { Temporal } from '@js-temporal/polyfill';
import { MonthOfOperation, YearOfOperation } from '../models';
import { MonthRow } from './MonthRow';
import { YearTable } from './YearTable';

const date = (value: string) => Temporal.PlainDate.from(value);

describe('operation table', () => {
  test('leaves uncalculated months empty but preserves zero-hour completed months', () => {
    expect(renderToStaticMarkup(<MonthRow monthNumber={2} today={date('2024-03-01')} />)).toContain('<td class="text-center"></td>');
    expect(renderToStaticMarkup(<MonthRow monthNumber={1} model={new MonthOfOperation(2024, 1, [])} today={date('2024-03-01')} />)).toContain('—');
  });

  test.each([
    ['2024-12-30', false],
    ['2024-12-31', false],
    ['2025-01-01', true],
  ])('shows yearly totals only after year end on %s', (today, completed) => {
    const model = YearOfOperation.calculate(date('2024-01-01'), date(today))[0];
    const html = renderToStaticMarkup(<YearTable model={model} today={date(today)}>{null}</YearTable>);
    const totals = html.split('<th scope="row">ВСЬОГО</th>')[1];
    if (completed) {
      expect(totals).toContain(`>${model.totalHours}</td>`);
      expect(totals).toContain(`>${model.totalSinceCommissioning}</td>`);
    } else {
      expect(totals).toContain('<td class="text-center"></td><td class="text-center"></td>');
    }
  });

  test.each([
    ['2024-02-28', false],
    ['2024-02-29', false],
    ['2024-03-01', true],
  ])('shows a leap-year month only after it ends on %s', (today, completed) => {
    const model = new MonthOfOperation(2024, 2, []);
    const html = renderToStaticMarkup(<MonthRow monthNumber={2} model={model} today={date(today)} />);
    expect(html.includes('—')).toBe(completed);
  });
});