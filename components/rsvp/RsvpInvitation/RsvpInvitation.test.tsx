import { within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import RsvpPage from '@/app/rsvp/page';

test('renders the preview shell and no-script fallback without an unhydrated form', () => {
  const html = renderToStaticMarkup(<RsvpPage />);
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
    invitation.getByText(
      /Използвайте примерни имена.*Нищо не се изпраща и не се запазва/,
    ),
  ).toBeDefined();
  expect(
    invitation
      .getByRole('link', { name: 'Обратно към поканата' })
      .getAttribute('href'),
  ).toBe('/');
  expect(
    invitation.getByText(
      /Ако не се появи, проверете дали JavaScript е разрешен/,
    ),
  ).toBeDefined();
  expect(main.querySelector('noscript > p')?.textContent).toBe(
    'За да попълните предварителния преглед, включете JavaScript в браузъра си.',
  );
  expect(main.querySelector('form, input, textarea, button')).toBeNull();
});
