import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { WeddingDay } from '.';

afterEach(cleanup);

test('shows ceremony and reception details alongside an ordered sample schedule', () => {
  render(<WeddingDay />);

  const celebration = within(
    screen.getByRole('region', { name: 'Сватбеният ден' }),
  );
  expect(celebration.getByRole('region', { name: 'Церемония' })).toBeDefined();
  expect(
    celebration.getByRole('region', { name: 'Празненство' }),
  ).toBeDefined();

  const schedule = within(screen.getByRole('region', { name: 'Програма' }));
  expect(schedule.getByText(/примерна програма/i)).toBeDefined();
  expect(
    within(schedule.getByRole('list')).getAllByRole('listitem'),
  ).toHaveLength(3);
});
