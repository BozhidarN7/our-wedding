import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { RsvpDemo } from '.';

afterEach(cleanup);

const viewLabel = 'Вижте примерния резултат';
const attendLabel = 'Ще присъства';
const declineLabel = 'Няма да присъства';
const errorText = 'Изберете отговор за този гост.';

function guest(name: string) {
  return within(screen.getByRole('radiogroup', { name }));
}

test('starts unanswered and associates validation with each missing guest', () => {
  render(<RsvpDemo />);

  const milaAttend = guest('Мила Петрова').getByRole<HTMLInputElement>(
    'radio',
    { name: attendLabel },
  );
  const milaDecline = guest('Мила Петрова').getByRole<HTMLInputElement>(
    'radio',
    { name: declineLabel },
  );
  const nikolaAttend = guest('Никола Петров').getByRole<HTMLInputElement>(
    'radio',
    { name: attendLabel },
  );
  const nikolaDecline = guest('Никола Петров').getByRole<HTMLInputElement>(
    'radio',
    { name: declineLabel },
  );
  const view = screen.getByRole('button', { name: viewLabel });

  for (const radio of [milaAttend, milaDecline, nikolaAttend, nikolaDecline]) {
    expect(radio.checked).toBe(false);
  }
  expect(screen.queryByText(errorText)).toBeNull();

  fireEvent.click(view);

  const milaError = guest('Мила Петрова').getByText(errorText);
  const nikolaError = guest('Никола Петров').getByText(errorText);
  expect(milaError.id).not.toBe(nikolaError.id);
  expect(
    guest('Мила Петрова').getAllByRole('radio', { description: errorText }),
  ).toHaveLength(2);
  expect(
    guest('Никола Петров').getAllByRole('radio', { description: errorText }),
  ).toHaveLength(2);
  const milaGroup = screen.getByRole('radiogroup', { name: 'Мила Петрова' });
  expect(milaGroup.getAttribute('aria-invalid')).toBe('true');
  expect(document.activeElement).toBe(milaAttend);
  expect(
    screen.queryByRole('heading', { name: 'Примерен резултат' }),
  ).toBeNull();

  fireEvent.click(milaDecline);
  expect(milaDecline.checked).toBe(true);
  expect(nikolaDecline.checked).toBe(false);
  expect(guest('Мила Петрова').queryByText(errorText)).toBeNull();
  expect(milaGroup.hasAttribute('aria-invalid')).toBe(false);

  fireEvent.click(view);
  expect(guest('Никола Петров').getByText(errorText)).toBe(nikolaError);
  expect(document.activeElement).toBe(nikolaAttend);
});

test('shows a mixed result and restores the selections on edit', () => {
  render(<RsvpDemo />);

  fireEvent.click(
    guest('Мила Петрова').getByRole('radio', { name: attendLabel }),
  );
  fireEvent.click(
    guest('Никола Петров').getByRole('radio', { name: declineLabel }),
  );
  fireEvent.click(screen.getByRole('button', { name: viewLabel }));

  const heading = screen.getByRole('heading', {
    level: 2,
    name: 'Примерен резултат',
  });
  const summary = within(
    screen.getByRole('region', { name: 'Примерен резултат' }),
  );
  expect(document.activeElement).toBe(heading);
  expect(summary.getByText(/Нищо не е изпратено или запазено/)).toBeDefined();
  expect(
    within(summary.getByText('Мила Петрова').parentElement!).getByRole(
      'definition',
    ).textContent,
  ).toBe(attendLabel);
  expect(
    within(summary.getByText('Никола Петров').parentElement!).getByRole(
      'definition',
    ).textContent,
  ).toBe(declineLabel);
  expect(summary.queryByRole('radio')).toBeNull();

  fireEvent.click(
    summary.getByRole('button', { name: 'Редактирайте отговорите' }),
  );

  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Присъствие на гостите' }),
  );
  expect(
    guest('Мила Петрова').getByRole('radio', {
      name: attendLabel,
      checked: true,
    }),
  ).toBeDefined();
  expect(
    guest('Никола Петров').getByRole('radio', {
      name: declineLabel,
      checked: true,
    }),
  ).toBeDefined();
});

test('accepts two declines and resets the result to unanswered choices', () => {
  render(<RsvpDemo />);

  fireEvent.click(
    guest('Мила Петрова').getByRole('radio', { name: declineLabel }),
  );
  fireEvent.click(
    guest('Никола Петров').getByRole('radio', { name: declineLabel }),
  );
  fireEvent.click(screen.getByRole('button', { name: viewLabel }));

  expect(
    screen.getAllByRole('definition').map((item) => item.textContent),
  ).toEqual([declineLabel, declineLabel]);
  fireEvent.click(screen.getByRole('button', { name: 'Започнете отначало' }));

  expect(
    screen.queryByRole('heading', { name: 'Примерен резултат' }),
  ).toBeNull();
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(4);
  expect(screen.queryByText(errorText)).toBeNull();
  expect(document.activeElement).toBe(
    guest('Мила Петрова').getByRole('radio', { name: attendLabel }),
  );
});

test('resets a partial draft and its validation without entering the result', () => {
  render(<RsvpDemo />);

  fireEvent.click(
    guest('Мила Петрова').getByRole('radio', { name: attendLabel }),
  );
  fireEvent.click(screen.getByRole('button', { name: viewLabel }));
  expect(guest('Никола Петров').getByText(errorText)).toBeDefined();

  fireEvent.click(screen.getByRole('button', { name: 'Започнете отначало' }));

  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(4);
  expect(screen.queryByText(errorText)).toBeNull();
  expect(document.activeElement).toBe(
    guest('Мила Петрова').getByRole('radio', { name: attendLabel }),
  );
});
