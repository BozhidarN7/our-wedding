import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { WeddingDay } from '.';

afterEach(cleanup);

test('shows ceremony and reception details alongside an ordered sample schedule', () => {
  render(<WeddingDay />);

  const celebration = within(
    screen.getByRole('region', { name: 'Сватбеният ден' }),
  );
  for (const name of ['Церемония', 'Празненство']) {
    const event = within(celebration.getByRole('region', { name }));

    expect(event.getByText('Предстои да бъде обявен')).toBeDefined();
    expect(event.getByText('Предстои да бъде обявено')).toBeDefined();
    expect(event.queryByRole('link')).toBeNull();
  }

  const schedule = within(screen.getByRole('region', { name: 'Програма' }));
  expect(schedule.getByText(/примерна програма/i)).toBeDefined();
  expect(
    within(schedule.getByRole('list'))
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(['Посрещане на гостите', 'Сватбена церемония', 'Вечеря и танци']);
});
