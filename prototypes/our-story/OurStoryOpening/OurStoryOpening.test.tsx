import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, expect, test } from 'vitest';
import { OurStoryOpening } from './OurStoryOpening';

afterEach(cleanup);

test('turns through the opening without exposing later pages or wrapping at the end', () => {
  render(<OurStoryOpening />);
  const cover = screen.getByRole('heading', {
    level: 1,
    name: 'Нашата история',
  });
  expect(screen.queryByText('29 март 2019')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Отвори албума' }));

  const noteTitle = screen.getByRole('heading', { name: 'Здравей!' });
  expect(document.activeElement).toBe(noteTitle);
  const note = within(screen.getByRole('blockquote'));
  expect(note.getByText('Здравей', { exact: true })).toBeTruthy();
  expect(note.getByText('С.', { exact: true })).toBeTruthy();

  for (const title of ['16 април 2019', '15 май 2019', 'Рожденият ти ден']) {
    fireEvent.click(screen.getByRole('button', { name: 'Напред' }));
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: title }),
    );
  }

  expect(screen.getAllByText('Място за архивна снимка')).toHaveLength(2);
  expect(screen.getByText('Юни 2019')).toHaveProperty('dateTime', '2019-06');
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Напред' }).disabled,
  ).toBe(true);

  for (let turn = 0; turn < 4; turn++) {
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
  }

  expect(document.activeElement).toBe(
    screen.getByRole('heading', { level: 1, name: 'Нашата история' }),
  );
  expect(cover.isConnected).toBe(false);
  expect(screen.queryByRole('button', { name: 'Назад' })).toBeNull();
});

test('the UI SDK agent can find and use all manual controls by name', async () => {
  const agent = createAgent();
  render(<OurStoryOpening />);

  for (const name of ['Отвори албума', 'Напред', 'Назад', 'Назад']) {
    expect(
      agent
        .snapshot()
        .filter((entry) => !entry.offPage)
        .map((entry) => entry.label),
    ).toContain(name);
    await act(async () => {
      const result = await agent.act({
        steps: [{ ref: name, action: 'press' }],
      });
      expect(result.ok, result.error?.message).toBe(true);
    });
  }

  expect(screen.getByRole('button', { name: 'Отвори албума' })).toBeTruthy();
});
