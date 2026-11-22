import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import Home from '@/app/page';

afterEach(cleanup);

test('renders a heading in the homepage main content', () => {
  render(<Home />);

  expect(
    within(screen.getByRole('main')).getByRole('heading', { level: 1 }),
  ).toBeDefined();
});
