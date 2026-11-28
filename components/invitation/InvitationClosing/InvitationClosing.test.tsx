import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InvitationClosing } from '.';

afterEach(cleanup);

test('explains how to contact the couple privately and respond for a group', () => {
  render(
    <InvitationClosing rsvpLink={<a href="/rsvp">Отговорете на поканата</a>} />,
  );

  const contact = within(screen.getByRole('region', { name: 'Контакт' }));
  expect(
    contact.getByText(
      /За алергии, корекции.*по канала, по който сте получили поканата/,
    ),
  ).toBeDefined();
  expect(
    contact.getByText(
      'Отговорете за себе си или от името на други гости (до 10 души).',
    ),
  ).toBeDefined();
  expect(
    contact
      .getByRole('link', { name: 'Отговорете на поканата' })
      .getAttribute('href'),
  ).toBe('/rsvp');
});
