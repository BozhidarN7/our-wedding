import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InvitationHero } from '.';

afterEach(cleanup);

test('shows the couple, date and portrait placeholders, and the supplied demo link', () => {
  render(<InvitationHero rsvpLink={<a href="/rsvp">Демо</a>} />);

  expect(
    screen.getByRole('heading', { level: 1, name: 'Божидар и Сиси' }),
  ).toBeDefined();
  expect(screen.getByText('Демонстрационна покана')).toBeDefined();
  expect(
    screen.getByText('Демо отговорите не се изпращат и не се запазват.'),
  ).toBeDefined();
  expect(screen.getByText('Датата предстои да бъде обявена.')).toBeDefined();
  expect(
    screen.getByText(/отброяването ще започне след потвърждение/i),
  ).toBeDefined();
  expect(
    within(screen.getByRole('figure')).getByText('Място за сватбена снимка'),
  ).toBeDefined();
  expect(screen.getByRole('link', { name: 'Демо' }).getAttribute('href')).toBe(
    '/rsvp',
  );
});
