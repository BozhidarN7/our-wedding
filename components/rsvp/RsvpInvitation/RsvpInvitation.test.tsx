import { within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import RsvpPage, { metadata } from '@/app/rsvp/page';

test('provides an RSVP-specific social preview', () => {
  expect(metadata.metadataBase?.toString()).toBe(
    'https://our-wedding-peach.vercel.app/',
  );
  expect(metadata.openGraph).toMatchObject({
    title: 'Отговор на поканата | Божидар и Сиси',
    description: 'Отговорете на поканата и ни кажете дали ще празнувате с нас.',
    type: 'website',
    locale: 'bg_BG',
    images: [
      {
        url: '/couple/sharing-preview-v1.png',
        width: 1200,
        height: 630,
        alt: 'Божидар и Сиси танцуват заедно',
      },
    ],
  });
  expect(metadata.twitter).toMatchObject({
    card: 'summary_large_image',
    title: 'Отговор на поканата | Божидар и Сиси',
    images: ['/couple/sharing-preview-v1.png'],
  });
});

test('renders the RSVP shell, privacy instructions, and fallback without an unhydrated form', () => {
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
      /Запазваме имената и отговорите само за организацията на сватбата/,
    ),
  ).toBeDefined();
  expect(
    invitation.getByText(
      /Ако известията са включени, организаторите получават в частен чат в Telegram само името на подателя и броя на гостите, за които се отнася отговорът\./,
    ),
  ).toBeDefined();
  expect(
    invitation.getByText(
      /За алергии, корекции.*лично по канала, по който сте получили поканата/,
    ),
  ).toBeDefined();
  expect(metadata.title).toBe('Отговор на поканата');
  expect(metadata.description).toContain('до 10 гости');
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
    'За да попълните формуляра, включете JavaScript в браузъра си.',
  );
  expect(main.querySelector('form, input, textarea, button')).toBeNull();
});
