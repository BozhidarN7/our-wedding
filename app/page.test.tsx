import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import Home from '@/app/page';

afterEach(cleanup);

test('introduces the wedding in the homepage main content', () => {
  render(<Home />);

  expect(
    within(screen.getByRole('main')).getByRole('heading', {
      level: 1,
      name: 'Together, with love.',
    }),
  ).toBeDefined();
});

test('links guests to the celebration details', () => {
  render(<Home />);

  const details = screen.getByRole('region', { name: 'The celebration' });
  const links = [
    screen.getByRole('link', { name: 'Wedding details' }),
    within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', {
      name: 'The celebration',
    }),
  ];

  for (const link of links) {
    expect(link.getAttribute('href')).toBe(`#${details.id}`);
  }
});
