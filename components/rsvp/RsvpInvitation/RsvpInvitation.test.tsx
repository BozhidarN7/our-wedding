import { within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { RsvpInvitation } from '.';

test('renders the demo shell and no-script fallback on the server', () => {
  const html = renderToStaticMarkup(
    <RsvpInvitation>
      <h2>Демонстрация на отговор</h2>
    </RsvpInvitation>,
  );
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const main = within(document.adoptNode(parsed.body)).getByRole('main');
  const invitation = within(main);

  expect(
    invitation.getByRole('heading', {
      level: 1,
      name: 'Ще празнувате ли с нас?',
    }),
  ).toBeDefined();
  expect(
    invitation.getByText(/Това не е истински отговор на поканата/),
  ).toBeDefined();
  expect(
    invitation
      .getByRole('link', { name: 'Обратно към поканата' })
      .getAttribute('href'),
  ).toBe('/');
  expect(
    invitation.getByRole('heading', {
      level: 2,
      name: 'Демонстрация на отговор',
    }),
  ).toBeDefined();
  expect(main.querySelector('noscript > p')?.textContent).toBe(
    'За да изпробвате демонстрацията, включете JavaScript в браузъра си.',
  );
});
