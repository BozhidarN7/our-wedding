import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Home from './page';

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
  render(<Home />);

  const dance = screen.getByRole('figure', {
    name: 'Танцът на Божидар и Сиси',
  });
  expect(dance.querySelector('img')?.getAttribute('src')).toBe(
    '/couple/dance.webp',
  );
  expect(dance.querySelector('canvas, button')).toBeNull();
  expect(
    screen.getByRole('heading', { name: 'Нашата история продължава с вас…' }),
  ).toBeDefined();
});

test('enables the dance story without a hero poster or toggle', () => {
  vi.stubEnv('NEXT_PUBLIC_WEDDING_3D', undefined);
  const { container } = render(<Home />);

  const hero = container.querySelector('[data-couple-slot="hero"]')!;
  const arrival = container.querySelector('[data-couple-slot="arrival"]')!;
  const closing = container.querySelector('[data-couple-slot="closing"]')!;
  const stage = container.querySelector('[data-couple-slot="wide"]')!;

  expect(hero.closest('figure')!.querySelector('img, button')).toBeNull();
  expect(stage.querySelector('img, button')).toBeNull();
  for (const element of [hero, arrival, closing, stage]) {
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('a, button')).toBeNull();
  }
  for (const [element, still] of [
    [arrival, 'arrival'],
    [closing, 'closing'],
  ] as const) {
    const image = element.querySelector('img');
    expect(image?.getAttribute('src')).toBe(`/couple/${still}.webp`);
    expect(image?.getAttribute('alt')).toBe('');
  }
  expect(
    container.querySelector('#schedule')!.compareDocumentPosition(arrival) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    arrival.compareDocumentPosition(
      container.querySelector('#guest-information')!,
    ) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(closing.closest('#contact')).not.toBeNull();
  expect(closing.querySelector('img')?.getAttribute('loading')).toBe('lazy');
  expect(container.querySelectorAll('a[href="/rsvp"]')).toHaveLength(2);
});
