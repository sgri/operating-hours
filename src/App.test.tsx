import { describe, expect, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  test('renders a non-negative previous operating hours input after the calculation date', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html.indexOf('id="today"')).toBeLessThan(html.indexOf('id="previousOperatingHours"'));
    expect(html).toContain('Напрацювання на дату розрахунку, годин');
    expect(html).toContain('type="number" id="previousOperatingHours" min="0" step="any" required="" value="0"');
  });
});