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
import type { StoryAlbum } from '../content';
import { openingAlbumFixture as opening } from '../openingAlbumFixture';
import { chapterOneFixture, groupedPhotosFixture } from '../storyFixtures';
import { StoryAlbumReader } from './index';

afterEach(cleanup);

const agent = createAgent();
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const heading = (name: string) =>
  screen.getByRole('heading', { name, level: 2 });

test('opens explicitly and renders only the selected authored logical page, immediately', () => {
  render(<StoryAlbumReader album={opening} />);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Нашата история' }),
  ).toBeTruthy();
  expect(screen.queryByText('29 март 2019')).toBeNull();
  expect(screen.queryByRole('navigation')).toBeNull();
  fireEvent.keyDown(button('Отвори албума'), { key: 'ArrowRight' });
  expect(screen.queryByText('29 март 2019')).toBeNull();

  fireEvent.click(button('Отвори албума'));
  expect(document.activeElement).toBe(heading('Здравей!'));
  const note = within(screen.getByRole('blockquote'));
  expect(note.getByText('Здравей', { exact: true })).toBeTruthy();
  expect(note.getByText('С.', { exact: true })).toBeTruthy();
  expect(heading('Здравей!').getAttribute('aria-describedby')).toBe(
    screen.getByText('Страница 1 от 4. Глава 1 от 6.').id,
  );
  expect(screen.queryByText('16 април 2019')).toBeNull();
  expect(screen.queryByText('15 май 2019')).toBeNull();

  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('16 април 2019'));
  expect(
    screen.getByText('След училище се разходихме. Изпратих те до вкъщи.'),
  ).toBeTruthy();
  expect(screen.queryByRole('blockquote')).toBeNull();
  expect(screen.queryByText('15 май 2019')).toBeNull();

  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('15 май 2019'));
  expect(screen.queryByText('Юни 2019')).toBeNull();
  expect(screen.queryByText('Портрет')).toBeNull();

  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('Рожденият ти ден'));
  expect(screen.getByText('Юни 2019')).toHaveProperty('dateTime', '2019-06');
  expect(screen.getAllByText('Архивната снимка не е налична')).toHaveLength(2);
  expect(screen.getByText('Портрет')).toBeTruthy();
  expect(screen.getByText('Снимка с тортата')).toBeTruthy();
  expect(screen.getByText('Страница 4 от 4. Глава 1 от 6.')).toBeTruthy();
  expect(screen.queryByText('Тестова страница')).toBeNull();
});

test('shows six non-interactive, unnamed-in-advance chapter segments and tracks chapter changes', () => {
  render(<StoryAlbumReader album={chapterOneFixture} />);
  fireEvent.click(button('Отвори албума'));
  const progress = within(
    screen.getByRole('list', { name: 'Глави на албума' }),
  );
  const segments = progress.getAllByRole('listitem');
  expect(segments).toHaveLength(6);
  expect(segments[0].getAttribute('aria-current')).toBe('step');
  expect(progress.queryAllByRole('button')).toHaveLength(0);
  expect(progress.queryAllByRole('link')).toHaveLength(0);
  expect(segments.every((segment) => segment.tabIndex === -1)).toBe(true);
  expect(screen.queryByText('Тестово продължение')).toBeNull();

  for (let i = 0; i < 4; i += 1) fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('Тестово продължение'));
  expect(screen.getByText('Тестова страница')).toBeTruthy();
  expect(screen.getByText('Страница 5 от 5. Глава 2 от 6.')).toBeTruthy();
  expect(segments[0].hasAttribute('aria-current')).toBe(false);
  expect(segments[1].getAttribute('aria-current')).toBe('step');

  fireEvent.click(button('Назад'));
  expect(document.activeElement).toBe(heading('Рожденият ти ден'));
  expect(segments[0].getAttribute('aria-current')).toBe('step');
  expect(screen.queryByText('Тестова страница')).toBeNull();
});

test('scoped arrow keys and buttons stop at both boundaries without wrapping or exiting', () => {
  render(
    <>
      <button>Извън албума</button>
      <StoryAlbumReader album={opening} />
    </>,
  );
  fireEvent.click(button('Отвори албума'));
  expect(button('Назад').disabled).toBe(true);
  fireEvent.click(button('Назад'));
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowLeft' });
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowRight', shiftKey: true });
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowRight', repeat: true });
  fireEvent.keyDown(button('Извън албума'), { key: 'ArrowRight' });
  expect(document.activeElement).toBe(heading('Здравей!'));

  for (const name of ['16 април 2019', '15 май 2019', 'Рожденият ти ден']) {
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(heading(name));
  }

  expect(button('Напред').disabled).toBe(true);
  fireEvent.click(button('Напред'));
  fireEvent.keyDown(heading('Рожденият ти ден'), { key: 'ArrowRight' });
  expect(document.activeElement).toBe(heading('Рожденият ти ден'));
  fireEvent.keyDown(heading('Рожденият ти ден'), { key: 'ArrowLeft' });
  expect(document.activeElement).toBe(heading('15 май 2019'));
});

test('the exit button and Escape restore focus to entry and reopening starts at the first page', () => {
  render(<StoryAlbumReader album={opening} />);
  expect(document.activeElement).toBe(document.body);
  fireEvent.click(button('Отвори албума'));
  fireEvent.click(button('Напред'));
  fireEvent.keyDown(heading('16 април 2019'), { key: 'Escape' });
  expect(document.activeElement).toBe(button('Отвори албума'));
  expect(screen.queryByRole('navigation')).toBeNull();

  fireEvent.click(button('Отвори албума'));
  expect(document.activeElement).toBe(heading('Здравей!'));
  fireEvent.click(button('Затвори албума'));
  expect(document.activeElement).toBe(button('Отвори албума'));
});

test('renders another authored layout and beat overrides without depending on opening IDs', () => {
  const [chapter] = groupedPhotosFixture.chapters;
  const [page, encore] = chapter.pages;
  const [reveal, hold] = page.beats;
  const album: StoryAlbum = {
    ...groupedPhotosFixture,
    chapters: [
      {
        ...chapter,
        pages: [
          {
            ...page,
            date: 'Скрита дата',
            caption: 'Скрит надпис',
            beats: [
              reveal,
              { ...hold, date: null, caption: 'Текст за групата.' },
            ],
          },
          encore,
        ],
      },
    ],
  };
  render(<StoryAlbumReader album={album} />);
  fireEvent.click(button('Отвори албума'));
  expect(document.activeElement).toBe(heading('Групирани снимки'));
  expect(screen.getAllByRole('figure')).toHaveLength(3);
  expect(screen.getByText('Текст за групата.')).toBeTruthy();
  expect(screen.queryByText('Скрит надпис')).toBeNull();
  expect(screen.queryByText('Скрита дата')).toBeNull();
  fireEvent.click(button('Напред'));
  expect(screen.getAllByRole('figure')).toHaveLength(1);
});

test('the UI SDK agent can find and use the Bulgarian album controls by name', async () => {
  render(<StoryAlbumReader album={opening} />);
  for (const name of ['Отвори албума', 'Напред', 'Назад', 'Затвори албума']) {
    const visible = agent.snapshot().filter((entry) => !entry.offPage);
    expect(visible.every((entry) => entry.label)).toBe(true);
    expect(visible.map((entry) => entry.label)).toContain(name);
    await act(async () => {
      const result = await agent.act({
        steps: [{ ref: name, action: 'press' }],
      });
      expect(result.ok, result.error?.message).toBe(true);
    });
  }
  expect(document.activeElement).toBe(button('Отвори албума'));
});
