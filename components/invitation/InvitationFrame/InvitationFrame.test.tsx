import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InvitationFrame } from '.';

afterEach(cleanup);

test('frames the supplied content with invitation branding and section navigation', () => {
  render(
    <InvitationFrame>
      <main>Съдържание</main>
    </InvitationFrame>,
  );

  const banner = screen.getByRole('banner');
  const footer = screen.getByRole('contentinfo');
  expect(within(banner).getByText('Сватбена покана')).toBeDefined();
  expect(
    within(banner).getByRole('navigation', { name: 'Раздели на поканата' }),
  ).toBeDefined();
  expect(screen.getByRole('main').textContent).toBe('Съдържание');
  expect(within(footer).getByText('Божидар и Сиси')).toBeDefined();
  expect(
    within(footer).getByText('Демонстрация с примерно съдържание'),
  ).toBeDefined();
});
