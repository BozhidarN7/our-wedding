import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import Home from './page';

afterEach(cleanup);

test('puts the invitation sections, navigation targets, and RSVP links together', () => {
  render(<Home />);

  const main = within(screen.getByRole('main'));
  const navigation = within(
    screen.getByRole('navigation', { name: 'Раздели на поканата' }),
  );
  for (const [link, section] of [
    ['Програма', 'Програма'],
    ['Места', 'Места и упътвания'],
    ['Въпроси', 'Често задавани въпроси'],
  ]) {
    expect(
      navigation.getByRole('link', { name: link }).getAttribute('href'),
    ).toBe(`#${main.getByRole('region', { name: section }).id}`);
  }

  expect(
    main
      .getAllByRole('link', { name: 'Пробвайте демото за отговор' })
      .map((link) => link.getAttribute('href')),
  ).toEqual(['/rsvp', '/rsvp']);
  expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
});
