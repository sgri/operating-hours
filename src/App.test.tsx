import { describe, expect, jest, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  test('renders a non-negative previous operating hours input after the calculation date', () => {
    const querySelector = jest.fn((_selector: string) => ({ content: 'v1.2.3' }));
    const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { title: 'Template title', querySelector } });

    try {
      const html = renderToStaticMarkup(<App />);

      expect(querySelector).toHaveBeenCalledWith('meta[name="application-version"]');
      expect(html).toContain('<h1 class="h3 mb-4">Template title <small');
      expect(html).toContain('<small class="text-muted">v1.2.3</small>');
      expect(html).toContain('Дата кінця розрахунку (включно)');
      expect(html.indexOf('id="today"')).toBeLessThan(html.indexOf('id="hoursPerDay"'));
      expect(html.indexOf('id="hoursPerDay"')).toBeLessThan(html.indexOf('id="previousOperatingHours"'));
      expect(html).toContain('Годин на день');
      expect(html).toContain('type="number" id="hoursPerDay" min="0" max="24" step="any" required="" value="8"');
      expect(html.indexOf('id="previousOperatingHours"')).toBeLessThan(html.indexOf('id="previousYearOperatingHours"'));
      expect(html).toContain('Напрацьовано з моменту введення виробу в експлуатацію до дати початку розрахунку, годин');
      expect(html).toContain('type="number" id="previousOperatingHours" min="0" step="any" required="" value="0"');
      expect(html).toContain('З них напрацьовано за  рік до дати початку розрахунку, годин</label>');
      expect(html).toContain('type="number" id="previousYearOperatingHours" min="0" max="0" step="1" required="" value="0"');
      expect(html).toContain('type="button" disabled="">Розгорнути</button>');
      expect(html.indexOf('Розрахувати</button>')).toBeLessThan(html.indexOf('Розгорнути</button>'));
    } finally {
      if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
      else Reflect.deleteProperty(globalThis, 'document');
    }
  });
});