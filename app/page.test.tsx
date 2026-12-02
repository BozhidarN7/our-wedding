import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Home, { metadata } from './page';
import RsvpPage from './rsvp/page';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: true }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('provides a dedicated social preview for the invitation', () => {
  expect(metadata.metadataBase?.toString()).toBe(
    'https://our-wedding-peach.vercel.app/',
  );
  expect(metadata.openGraph).toMatchObject({
    title: 'Сватбата на Божидар и Сиси',
    description: 'Каним ви да отпразнуваме любовта заедно!',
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
    images: ['/couple/sharing-preview-v1.png'],
  });
});

test('puts the invitation sections, navigation targets, and RSVP links together', () => {
  render(<Home />);

  const main = within(screen.getByRole('main'));
  const navigation = within(
    screen.getByRole('navigation', { name: 'Раздели на поканата' }),
  );
  for (const [link, section] of [
    ['Програма', 'Програма'],
    ['За гостите', 'За гостите'],
    ['Въпроси', 'Често задавани въпроси'],
  ]) {
    expect(
      navigation.getByRole('link', { name: link }).getAttribute('href'),
    ).toBe(`#${main.getByRole('region', { name: section }).id}`);
  }

  const rsvpLabel = 'Отговорете на поканата';
  expect(main.getAllByRole('link', { name: rsvpLabel })).toHaveLength(2);
  for (const name of ['Божидар и Сиси', 'Контакт']) {
    const section = within(main.getByRole('region', { name }));
    expect(
      section.getByRole('link', { name: rsvpLabel }).getAttribute('href'),
    ).toBe('/rsvp');
  }
  expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
});

test('keeps the dance still and invitation when 3D is explicitly disabled', () => {
  vi.stubEnv('NEXT_PUBLIC_WEDDING_3D', '0');
  const { container } = render(<Home />);

  const dance = screen.getByRole('figure', {
    name: 'Танцът на Божидар и Сиси',
  });
  expect(dance.querySelector('img')?.getAttribute('src')).toBe(
    '/couple/dance.webp',
  );
  expect(dance.querySelector('canvas, button')).toBeNull();
  expect(
    container.querySelector('[data-couple-opening], [data-couple-stage]'),
  ).toBeNull();
  expect(
    screen.getByRole('heading', { name: 'Нашата история продължава с вас…' }),
  ).toBeDefined();
});

test('keeps a decorative opening between the date and RSVP and a separate stage', () => {
  vi.stubEnv('NEXT_PUBLIC_WEDDING_3D', undefined);
  const { container } = render(<Home />);

  const opening = container.querySelector('[data-couple-opening]')!;
  const stage = container.querySelector('[data-couple-stage]')!;
  const hero = screen.getByRole('region', { name: 'Божидар и Сиси' });

  const poster = hero.querySelector('figure img[src="/couple/dance.webp"]');
  expect(poster?.getAttribute('loading')).toBe('lazy');
  expect(hero.querySelector('canvas')).toBeNull();
  expect(opening.previousElementSibling?.querySelector('time')).not.toBeNull();
  expect(opening.parentElement?.nextElementSibling?.getAttribute('href')).toBe(
    '/rsvp',
  );
  expect(hero.querySelector('[data-couple-cue="invitation"]')).not.toBeNull();
  expect(hero.contains(stage)).toBe(false);
  expect(container.querySelectorAll('[data-couple-stage]')).toHaveLength(1);
  for (const element of [opening, stage]) {
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('a, button')).toBeNull();
  }
  const still = container.querySelector(
    '#contact img[src="/couple/closing.webp"]',
  );
  expect(still?.getAttribute('alt')).toBe('');
  expect(still?.getAttribute('loading')).toBe('lazy');
  expect(container.querySelectorAll('a[href="/rsvp"]')).toHaveLength(2);
});

test.each(['0', '1'])(
  'renders the silent music control and letter cue with 3D set to %s',
  (enabled) => {
    vi.stubEnv('NEXT_PUBLIC_WEDDING_3D', enabled);
    const { container } = render(<Home />);

    const masthead = within(screen.getByRole('banner'));
    const play = masthead.getByRole('button', { name: 'Пусни музика' });
    expect(
      play
        .closest('[data-invitation-music]')
        ?.getAttribute('data-invitation-music'),
    ).toBe('idle');

    const letter = screen.getByRole('heading', {
      name: 'Нашата история продължава с вас…',
    });
    expect(container.querySelector('[data-invitation-letter]')).toBe(letter);
    expect(letter.getAttribute('data-couple-cue')).toBe(
      enabled === '1' ? 'invitation' : null,
    );
  },
);

test('keeps the invitation music and letter cue off the RSVP page', () => {
  const { container } = render(<RsvpPage />);

  expect(
    screen.getByRole('heading', { name: 'Ще празнувате ли с нас?' }),
  ).toBeDefined();
  expect(screen.queryByRole('button', { name: 'Пусни музика' })).toBeNull();
  expect(
    container.querySelector(
      '[data-invitation-music], [data-invitation-letter]',
    ),
  ).toBeNull();
});
