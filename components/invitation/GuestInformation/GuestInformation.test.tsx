import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { GuestInformation } from '.';

afterEach(cleanup);

test('shows the optional dress code and parking without repeating venue directions', () => {
  render(<GuestInformation />);

  expect(
    screen.queryByRole('region', { name: 'Места и упътвания' }),
  ).toBeNull();

  const dressCode = within(screen.getByRole('region', { name: 'Дрескод' }));
  expect(dressCode.getByText(/няма задължителен дрескод/i)).toBeDefined();
  expect(
    dressCode.getByText(/в цвят, в който се чувствате красиви/i),
  ).toBeDefined();
  expect(
    dressCode.getByRole('img', {
      name: /пепел от рози и салвиево зелено/i,
    }),
  ).toBeDefined();

  const parking = within(screen.getByRole('region', { name: 'Паркиране' }));
  expect(parking.getByText(/църквата няма собствен паркинг/i)).toBeDefined();
  expect(
    parking.getByText(/само на свободни места по околните улици/i),
  ).toBeDefined();
  expect(
    parking.getByText(/за гражданската церемония има обособен паркинг/i),
  ).toBeDefined();
});

test('explains who can be included in one RSVP in a native disclosure', () => {
  render(<GuestInformation />);

  const faq = within(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
  const question = faq.getByText(
    'Мога ли да отговоря от името на други гости?',
  );
  expect(question.tagName).toBe('SUMMARY');
  const disclosure = question.closest('details')!;
  expect(disclosure.open).toBe(false);
  expect(
    within(disclosure).getByText(
      /за 1 до 10 гости, със или без да включите себе си/,
    ),
  ).toBeDefined();
});

test('explains accommodation coverage and overnight stays at the venue', () => {
  render(<GuestInformation />);

  const faq = within(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
  const question = faq.getByText('Ще има ли настаняване за гостите?');
  const answer = within(question.closest('details')!).getByText(
    /ще поемем разходите за настаняването ви/,
  );
  expect(answer.textContent).toContain(
    'Сватбеният дом „Водолей“ също разполага с места за нощувка.',
  );
  expect(answer.textContent).toContain('не е резервация');
});

test('places the seating plan between guest notes and FAQ', () => {
  render(<GuestInformation />);

  const seating = screen.getByRole('region', { name: 'План на местата' });
  expect(seating.previousElementSibling?.id).toBe('guest-information');
  expect(seating.nextElementSibling).toBe(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
});
