import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { InvitationHero } from '.';

vi.mock('@/components/invitation/wedding-content', async (importOriginal) => {
  const content =
    await importOriginal<
      typeof import('@/components/invitation/wedding-content')
    >();
  return { ...content, invitation: { ...content.invitation, isSample: false } };
});

afterEach(cleanup);

test('shows the invitation and RSVP preview notice even for non-sample wedding content', () => {
  render(
    <InvitationHero rsvpLink={<a href="/rsvp">Отговорете на поканата</a>} />,
  );

  expect(
    screen.getByRole('heading', { level: 1, name: 'Божидар и Сиси' }),
  ).toBeDefined();
  expect(screen.queryByText('Демонстрационна покана')).toBeNull();
  expect(
    screen.getByText(
      'Предварителен преглед: отговорите не се изпращат и не се запазват.',
    ),
  ).toBeDefined();
  expect(screen.getByText('15.05.2027')).toBeDefined();
  expect(screen.getByRole('region', { name: 'До нашето „Да!“' })).toBeDefined();
  expect(
    screen.getByRole('figure', { name: 'Танцът на Божидар и Сиси' }),
  ).toBeDefined();
  expect(screen.queryByText('Място за сватбена снимка')).toBeNull();
  expect(
    screen.getByRole('heading', {
      level: 2,
      name: 'Нашата история продължава с вас…',
    }),
  ).toBeDefined();
  for (const paragraph of [
    'Всяка любов има своя история, а нашата ни доведе до един от най-красивите моменти в живота ни.',
    'С много любов, вълнение и усмивки ви каним да бъдете част от деня, в който ще си кажем най-важното „Да!“.',
    'Защото най-хубавите моменти са още по-специални, когато са споделени с любимите хора.',
  ]) {
    expect(screen.getByText(paragraph).tagName).toBe('P');
  }
  const signoff = screen.getByText('Нека отпразнуваме любовта заедно!');
  expect(signoff.tagName).toBe('STRONG');
  expect(signoff.parentElement?.textContent).toBe(
    'Нека отпразнуваме любовта заедно! ❤️',
  );
  expect(
    screen
      .getByRole('link', { name: 'Отговорете на поканата' })
      .getAttribute('href'),
  ).toBe('/rsvp');
});
