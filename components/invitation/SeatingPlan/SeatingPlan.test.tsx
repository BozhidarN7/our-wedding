import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { SeatingPlan } from '.';

afterEach(cleanup);

test('announces the release timing and describes the schematic in text', () => {
  render(<SeatingPlan />);

  expect(screen.getByRole('region', { name: 'План на местата' })).toBeDefined();
  expect(screen.getByText(/един месец преди сватбата/)).toBeDefined();
  expect(
    screen.getByText(
      'Схематичен план: 12 маси за гости с по 8 места и отделна маса за екипа в ъгъла.',
    ),
  ).toBeDefined();
});

test('draws twelve numbered round tables with eight blank chairs and a separate vendor table', () => {
  render(<SeatingPlan />);

  const tables = Array.from(
    screen.getByRole('figure').querySelectorAll('svg > g'),
  );
  expect(tables).toHaveLength(13);
  const vendorTable = tables.pop();

  tables.forEach((table, index) => {
    expect(table.textContent).toBe(String(index + 1));
    expect(table.querySelectorAll('circle')).toHaveLength(1);
    expect(table.querySelectorAll('rect')).toHaveLength(8);
  });

  expect(vendorTable?.textContent).toBe('Екип');
  expect(vendorTable?.querySelectorAll('circle')).toHaveLength(1);
  expect(vendorTable?.querySelectorAll('rect')).toHaveLength(0);
});
