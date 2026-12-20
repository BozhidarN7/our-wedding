import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { gsap } from 'gsap';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { StoryAlbum } from '../content';
import { openingAlbumFixture } from '../openingAlbumFixture';
import {
  architectureOpeningFixture,
  chapterOneFixture,
  groupedPhotosFixture,
} from '../storyFixtures';
import { StoryAlbumReader } from './index';

beforeEach(() => motionPreference(true));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const agent = createAgent();
const opening = architectureOpeningFixture;
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const heading = (name: string) =>
  screen.getByRole('heading', { name, level: 2 });

function motionPreference(matches: boolean, desktop = true) {
  const motion = Object.assign(new EventTarget(), { matches });
  const width = Object.assign(new EventTarget(), { matches: desktop });
  vi.stubGlobal('matchMedia', (query: string) =>
    query === '(min-width: 48rem)'
      ? width
      : query === '(prefers-reduced-motion: reduce)'
        ? motion
        : Object.assign(new EventTarget(), { matches: false }),
  );
  return motion;
}

function currentTurn() {
  const turns = gsap.globalTimeline.getChildren(false, false, true);
  expect(turns).toHaveLength(1);
  return turns[0].pause();
}

function paperStack(container: HTMLElement, side: 'left' | 'right') {
  return container.querySelector<HTMLElement>(`[data-paper-stack="${side}"]`)!;
}

test('lands the cover over the mounted spread and restores focus when entry is cancelled', () => {
  const query = motionPreference(false);
  const bounds = new DOMRect(100, 100, 360, 432);
  const dimensions = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue(bounds);
  const width = vi
    .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
    .mockReturnValue(360);
  const height = vi
    .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
    .mockReturnValue(432);
  try {
    const { container } = render(<StoryAlbumReader album={opening} />);
    fireEvent.click(button('Отвори албума'));
    const main = screen.getByRole('main');
    expect(document.activeElement).toBe(main);
    const paper = container.querySelector('[data-book-side=right]');
    const entrance = currentTurn();
    act(() => {
      entrance.progress(0.6);
    });
    expect(
      container.querySelector<HTMLElement>('[data-reader-cover-sheet]')?.style
        .transform,
    ).toContain('rotateY(-180deg)');
    Object.assign(query, { matches: true });
    act(() => {
      query.dispatchEvent(
        Object.assign(new Event('change'), { matches: true }),
      );
    });
    expect(container.querySelector('[data-reader-cover-sheet]')).toBeNull();
    expect(container.querySelector('[data-book-side=right]')).toBe(paper);
    expect(document.activeElement).toBe(heading('Здравей!'));

    fireEvent.keyDown(heading('Здравей!'), { key: 'Escape' });
    Object.assign(query, { matches: false });
    fireEvent.click(button('Отвори албума'));
    fireEvent.keyDown(screen.getByRole('main'), { key: 'Escape' });
    expect(document.activeElement).toBe(button('Отвори албума'));
    expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
  } finally {
    dimensions.mockRestore();
    width.mockRestore();
    height.mockRestore();
  }
});

test('opens explicitly to two facing story pages and turns to the next pair', () => {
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
    screen.getByText('Страници 1–2 от 4. Глава 1 от 6.').id,
  );
  expect(heading('Здравей!').closest('[data-book-side="left"]')).toBeTruthy();
  expect(
    heading('Тестов надпис').closest('[data-book-side="right"]'),
  ).toBeTruthy();
  expect(
    screen.getByText('Текст за проверка на първата двойка страници.'),
  ).toBeTruthy();
  expect(screen.queryByText('Тестова дата')).toBeNull();
  expect(screen.queryByText('Юни 2019')).toBeNull();

  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('Тестова дата'));
  expect(screen.queryByRole('blockquote')).toBeNull();
  expect(heading('Тестов рожден ден')).toBeTruthy();
  expect(screen.getByText('Юни 2019')).toHaveProperty('dateTime', '2019-06');
  expect(screen.getAllByText('Архивната снимка не е налична')).toHaveLength(2);
  expect(screen.getByText('Портрет')).toBeTruthy();
  expect(screen.getByText('Снимка с тортата')).toBeTruthy();
  expect(screen.getByText('Страници 3–4 от 4. Глава 1 от 6.')).toBeTruthy();
  expect(screen.queryByText('Тестова страница')).toBeNull();
});

test('shows one authored page at a time on a phone, with both birthday photos in manual mode', () => {
  motionPreference(true, false);
  const { container } = render(
    <StoryAlbumReader album={openingAlbumFixture} />,
  );
  const leaf = () => screen.getByRole('article');
  const figureIds = () =>
    Array.from(container.querySelectorAll('figure[data-asset]'), (figure) =>
      figure.getAttribute('data-asset'),
    );

  fireEvent.click(button('Отвори албума'));
  expect(leaf().dataset.storyPage).toBe('c01-p01-note');
  expect(figureIds()).toEqual(['a01-note']);
  expect(document.activeElement).toBe(heading('Здравей!'));
  expect(screen.getByText('Страница 1 от 2. Глава 1 от 6.')).toBeTruthy();
  expect(button('Назад').disabled).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
  expect(leaf().dataset.storyPage).toBe('c01-p04-birthday');
  expect(figureIds()).toEqual(['a01-portrait', 'a01-cake']);
  expect(document.activeElement).toBe(heading('Рожденият ден на Сиси'));
  expect(screen.getByText('Страница 2 от 2. Глава 1 от 6.')).toBeTruthy();
  expect(button('Напред').disabled).toBe(true);
  fireEvent.click(button('Назад'));
  expect(leaf().dataset.storyPage).toBe('c01-p01-note');
  expect(figureIds()).toEqual(['a01-note']);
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

  fireEvent.click(button('Напред'));
  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('Тестово продължение'));
  expect(screen.getByText('Тестова страница')).toBeTruthy();
  expect(screen.getByText('Страница 5 от 5. Глава 2 от 6.')).toBeTruthy();
  expect(segments[0].hasAttribute('aria-current')).toBe(false);
  expect(segments[1].getAttribute('aria-current')).toBe('step');
  expect(button('Напред').disabled).toBe(true);
  expect(screen.getAllByRole('article')).toHaveLength(1);

  fireEvent.click(button('Назад'));
  expect(document.activeElement).toBe(heading('Тестова дата'));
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

  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(heading('Тестова дата'));

  expect(button('Напред').disabled).toBe(true);
  fireEvent.click(button('Напред'));
  fireEvent.keyDown(heading('Тестов рожден ден'), { key: 'ArrowRight' });
  expect(document.activeElement).toBe(heading('Тестова дата'));
  fireEvent.keyDown(heading('Тестов рожден ден'), { key: 'ArrowLeft' });
  expect(document.activeElement).toBe(heading('Здравей!'));
});

test('the exit button and Escape restore focus to entry and reopening starts at the first page', () => {
  render(<StoryAlbumReader album={opening} />);
  expect(document.activeElement).toBe(document.body);
  fireEvent.click(button('Отвори албума'));
  fireEvent.click(button('Напред'));
  fireEvent.keyDown(heading('Тестова дата'), { key: 'Escape' });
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
          { ...encore, title: 'Още една снимка' },
        ],
      },
    ],
  };
  render(<StoryAlbumReader album={album} />);
  fireEvent.click(button('Отвори албума'));
  expect(document.activeElement).toBe(heading('Групирани снимки'));
  expect(
    within(
      screen.getByRole('article', { name: 'Групирани снимки' }),
    ).getAllByRole('figure'),
  ).toHaveLength(3);
  expect(screen.getByText('Текст за групата.')).toBeTruthy();
  expect(screen.queryByText('Скрит надпис')).toBeNull();
  expect(screen.queryByText('Скрита дата')).toBeNull();
  expect(screen.getAllByRole('figure')).toHaveLength(4);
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

test('reveals the destination on the turning sheet and underneath it in both directions', () => {
  motionPreference(false);
  const { container } = render(<StoryAlbumReader album={chapterOneFixture} />);
  const stage = () => container.querySelector('[data-page-turn]');
  const paperFor = (text: string) =>
    screen.getByText(text).closest('[data-book-side]');
  fireEvent.click(button('Отвори албума'));
  const left = paperStack(container, 'left');
  const right = paperStack(container, 'right');
  expect([left.dataset.leaves, right.dataset.leaves]).toEqual(['0', '2']);
  fireEvent.click(button('Напред'));
  const forward = currentTurn();
  expect(forward.duration()).toBe(0.7);
  expect(stage()?.getAttribute('data-page-turn')).toBe('forward');
  act(() => {
    forward.progress(0.65);
  });
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowRight' });
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowLeft' });
  fireEvent.click(button('Напред'));
  expect(currentTurn()).toBe(forward);
  expect(
    paperFor('Тестова дата')?.querySelector('[data-paper-shade]'),
  ).toBeTruthy();
  expect(paperFor('Тестов рожден ден')?.getAttribute('aria-hidden')).toBe(
    'true',
  );
  expect(screen.queryByRole('heading', { name: 'Тестова дата' })).toBeNull();
  expect(document.activeElement).toBe(heading('Здравей!'));
  expect(screen.getByText('Страници 1–2 от 5. Глава 1 от 6.')).toBeTruthy();
  expect([left.dataset.leaves, right.dataset.leaves]).toEqual(['0', '2']);
  expect(left.style.getPropertyValue('--turn-depth')).toBe('0px');
  expect(right.style.getPropertyValue('--turn-depth')).toBe('3.5px');

  act(() => {
    forward.progress(1);
  });
  expect(document.activeElement).toBe(heading('Тестова дата'));
  expect(stage()).toBeNull();
  expect(screen.queryByText('Тестов надпис')).toBeNull();
  expect([left.dataset.leaves, right.dataset.leaves]).toEqual(['1', '1']);
  expect(left.style.getPropertyValue('--turn-depth')).toBe('');

  fireEvent.click(button('Назад'));
  const backward = currentTurn();
  expect(stage()?.getAttribute('data-page-turn')).toBe('backward');
  act(() => {
    backward.progress(0.65);
  });
  expect(
    paperFor('Тестов надпис')?.querySelector('[data-paper-shade]'),
  ).toBeTruthy();
  expect(paperFor('Здравей!')?.getAttribute('aria-hidden')).toBe('true');
  expect(screen.queryByRole('heading', { name: 'Здравей!' })).toBeNull();
  expect(document.activeElement).toBe(heading('Тестова дата'));
  expect(left.style.getPropertyValue('--turn-depth')).toBe('0px');
  act(() => {
    backward.progress(1);
  });
  expect(document.activeElement).toBe(heading('Здравей!'));
  expect([left.dataset.leaves, right.dataset.leaves]).toEqual(['0', '2']);
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test('Escape cancels an in-flight turn and unmount reverts styles and removes the listener', () => {
  const query = motionPreference(false);
  const removeListener = vi.spyOn(query, 'removeEventListener');
  const { container, unmount } = render(<StoryAlbumReader album={opening} />);
  fireEvent.click(button('Отвори албума'));
  fireEvent.keyDown(heading('Здравей!'), { key: 'ArrowRight' });
  const forward = currentTurn();
  act(() => {
    forward.progress(0.5);
  });
  fireEvent.keyDown(heading('Здравей!'), { key: 'Escape' });
  expect(document.activeElement).toBe(button('Отвори албума'));
  expect(removeListener).toHaveBeenCalledTimes(1);
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
  fireEvent.click(button('Отвори албума'));
  expect(document.activeElement).toBe(heading('Здравей!'));
  expect(paperStack(container, 'left').dataset.leaves).toBe('0');
  expect(paperStack(container, 'right').dataset.leaves).toBe('1');
  fireEvent.click(button('Напред'));
  const next = currentTurn();
  act(() => {
    next.progress(0.5);
  });
  const movingLayer = container.querySelector<HTMLElement>(
    '[data-page-turn] [style*="transform:"]',
  );
  expect(movingLayer?.style.transform).toContain('rotateY');
  unmount();
  expect(movingLayer?.style.transform).toBe('');
  expect(removeListener).toHaveBeenCalledTimes(2);
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test('cuts without a timeline for reduced motion and resolves a running turn when the preference changes', () => {
  const query = motionPreference(true);
  const { container } = render(<StoryAlbumReader album={opening} />);
  fireEvent.click(button('Отвори албума'));
  fireEvent.click(button('Напред'));
  expect(document.activeElement).toBe(heading('Тестова дата'));
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
  expect(paperStack(container, 'left').dataset.leaves).toBe('1');

  query.matches = false;
  fireEvent.click(button('Назад'));
  const backward = currentTurn();
  act(() => {
    backward.progress(0.35);
  });
  query.matches = true;
  act(() => {
    query.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
  });
  expect(document.activeElement).toBe(heading('Здравей!'));
  expect(paperStack(container, 'left').dataset.leaves).toBe('0');
  expect(container.querySelector('[data-page-turn]')).toBeNull();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});
