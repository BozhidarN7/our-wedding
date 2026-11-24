import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InvitationClosing } from '.';

afterEach(cleanup);

test('shows the contact placeholder and explains the group RSVP preview', () => {
  render(
    <InvitationClosing rsvpLink={<a href="/rsvp">Отговорете на поканата</a>} />,
  );

  const contact = within(screen.getByRole('region', { name: 'Контакт' }));
  expect(contact.getByText(/канал за връзка ще бъде добавен/i)).toBeDefined();
  expect(
    contact.getByText(/до 10\)\. Няма да получим отговора ви\./),
  ).toBeDefined();
  expect(
    contact
      .getByRole('link', { name: 'Отговорете на поканата' })
      .getAttribute('href'),
  ).toBe('/rsvp');
});
