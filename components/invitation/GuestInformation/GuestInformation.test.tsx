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

test('presents answers as native disclosures', () => {
  render(<GuestInformation />);

  const faq = within(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
  const question = faq.getByText('Мога ли да потвърдя присъствие сега?');
  expect(question.tagName).toBe('SUMMARY');
  expect(question.closest('details')?.open).toBe(false);
  expect(faq.getByText(/не изпраща и не запазва отговори/i)).toBeDefined();
});

test('places the seating plan between guest notes and FAQ', () => {
  render(<GuestInformation />);

  const seating = screen.getByRole('region', { name: 'План на местата' });
  expect(seating.previousElementSibling?.id).toBe('guest-information');
  expect(seating.nextElementSibling).toBe(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
});
