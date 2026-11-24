import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { InvitationFrame } from '.';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

test('uses glass only when the invitation is scrolled', () => {
  vi.stubGlobal('scrollY', 0);
  render(<InvitationFrame>Съдържание</InvitationFrame>);

  const header = screen.getByRole('banner');
  expect(header.hasAttribute('data-scrolled')).toBe(false);

  vi.stubGlobal('scrollY', 100);
  fireEvent.scroll(window);
  expect(header.getAttribute('data-scrolled')).toBe('true');

  vi.stubGlobal('scrollY', 0);
  fireEvent.scroll(window);
  expect(header.hasAttribute('data-scrolled')).toBe(false);
});
