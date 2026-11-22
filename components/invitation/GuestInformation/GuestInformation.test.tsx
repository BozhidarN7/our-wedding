import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { GuestInformation } from '.';

afterEach(cleanup);

test('labels unconfirmed guest information and presents answers as native disclosures', () => {
  render(<GuestInformation />);

  const venues = within(
    screen.getByRole('region', { name: 'Места и упътвания' }),
  );
  expect(venues.getByText(/още не са потвърдени/i)).toBeDefined();
  expect(venues.queryByRole('link')).toBeNull();
  expect(screen.getByRole('region', { name: 'Дрескод' })).toBeDefined();
  expect(screen.getByRole('region', { name: 'Паркиране' })).toBeDefined();

  const faq = within(
    screen.getByRole('region', { name: 'Често задавани въпроси' }),
  );
  const question = faq.getByText('Мога ли да потвърдя присъствие сега?');
  expect(question.tagName).toBe('SUMMARY');
  expect(question.closest('details')?.open).toBe(false);
  expect(faq.getByText(/не изпраща и не запазва отговори/i)).toBeDefined();
});
