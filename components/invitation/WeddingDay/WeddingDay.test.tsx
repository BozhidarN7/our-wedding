import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { WeddingDay } from '.';

afterEach(cleanup);

test('shows the church ceremony first with both venue addresses and a timed schedule', () => {
  render(<WeddingDay />);

  const celebration = within(
    screen.getByRole('region', { name: 'Сватбеният ден' }),
  );
  const events = [
    [
      'Църковен брак',
      '15:00',
      'Храм „Свето Възнесение Господне“',
      'ул. „Славянска“ 14, Пловдив',
      'https://maps.app.goo.gl/6VDKr4M1Vgnqja6Q8',
    ],
    [
      'Церемония',
      '17:00',
      'Сватбен дом "Водолей"',
      'бул. „Асеновградско шосе“, разклон за Крумово',
      'https://maps.app.goo.gl/w2WZzU9d7jQYWzz1A',
    ],
  ];
  expect(
    celebration
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(events.map(([name]) => name));

  for (const [name, time, place, address, mapUrl] of events) {
    const event = within(celebration.getByRole('region', { name }));

    expect(event.getByText(time)).toBeDefined();
    expect(event.getByText(place)).toBeDefined();
    expect(event.getByText(address)).toBeDefined();
    expect(
      event
        .getByRole('link', { name: `Отвори на картата: ${place}` })
        .getAttribute('href'),
    ).toBe(mapUrl);
  }

  const schedule = within(screen.getByRole('region', { name: 'Програма' }));
  expect(
    within(schedule.getByRole('list'))
      .getAllByRole('listitem')
      .map((item) => [
        item.querySelector('time')?.textContent,
        within(item).getByRole('heading', { level: 3 }).textContent,
      ]),
  ).toEqual([
    ['15:00', 'Венчавка'],
    ['16:00', 'Welcome drink'],
    ['17:00', 'Граждански брак'],
    ['17:30', 'Снимки с булката и младоженеца'],
    ['18:30', 'Вечеря и танци'],
  ]);
});
