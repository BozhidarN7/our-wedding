import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InvitationClosing } from '.';

afterEach(cleanup);

test('keeps the contact placeholder and the supplied demo link visible', () => {
  render(<InvitationClosing rsvpLink={<a href="/rsvp">Демо</a>} />);

  const contact = within(screen.getByRole('region', { name: 'Контакт' }));
  expect(contact.getByText(/канал за връзка ще бъде добавен/i)).toBeDefined();
  expect(contact.getByRole('link', { name: 'Демо' }).getAttribute('href')).toBe(
    '/rsvp',
  );
});
