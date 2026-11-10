import { describe, expect, jest, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  test('renders a non-negative previous operating hours input after the calculation date', () => {
    const querySelector = jest.fn((_selector: string) => ({ content: 'v1.2.3' }));
    const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector } });

    try {
      const html = renderToStaticMarkup(<App />);

      expect(querySelector).toHaveBeenCalledWith('meta[name="application-version"]');
      expect(html).toContain('<small class="text-muted">v1.2.3</small>');
      expect(html.indexOf('id="today"')).toBeLessThan(html.indexOf('id="previousOperatingHours"'));
      expect(html).toContain('Напрацювання на дату розрахунку, годин');
      expect(html).toContain('type="number" id="previousOperatingHours" min="0" step="any" required="" value="0"');
    } finally {
      if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
      else Reflect.deleteProperty(globalThis, 'document');
    }
  });
});