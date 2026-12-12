import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import type { ComponentProps } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { firstsReviewAlbum, reviewThroughFirsts } from '../firstsReviewAlbum';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from '../reunionReviewAlbum';
import {
  reviewThroughTravel,
  spreadTravelReview,
  travelReviewAlbum,
} from '../travelReviewAlbum';
import { OpeningPreview } from './OpeningPreview';
import type { StoryAlbum } from '@/components/our-story/content';
import { firstsOutgoingTurn } from '@/components/our-story/firstsChapter';
import type { PlaybackClock } from '@/components/our-story/playbackController';
import { reunionOutgoingTurn } from '@/components/our-story/reunionChapter';
import {
  travelChapter,
  travelOutgoingTurn,
} from '@/components/our-story/travelChapter';
import { compileTimeline } from '@/components/our-story/timeline';

const button = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const main = () => screen.getByRole('main');
const book = () => main().querySelector<HTMLElement>('[data-book]')!;
const page = () => within(book()).getByRole('article');
const assets = () =>
  Array.from(book().querySelectorAll('figure'), (figure) =>
    figure.getAttribute('data-asset'),
  );
const start = 'Преживей историята';
const sound = 'Музика';
const portrait = 'c01-p04-birthday.portrait';
const cake = 'c01-p04-birthday.cake';
const pair = 'c01-p04-birthday.pair';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderPreview(
  props: Omit<ComponentProps<typeof OpeningPreview>, 'clock'> = {},
) {
  let now = 5000;
  const frames = new Set<() => void>();
  const clock: PlaybackClock = {
    now: () => now,
    requestFrame(callback) {
      frames.add(callback);
      return () => frames.delete(callback);
    },
  };
  render(<OpeningPreview {...props} clock={clock} />);
  return (elapsedMs: number) => {
    now += elapsedMs;
    act(() => {
      for (const frame of [...frames]) {
        frames.delete(frame);
        frame();
      }
    });
  };
}

it('plays the complete 41.6-second chapter in authored order without revealing the next leaf during a turn', () => {
  const createAudio = vi.fn();
  vi.stubGlobal('Audio', createAudio);
  const advance = renderPreview();

  advance(60_000);
  expect(book().dataset.book).toBe('closed');
  expect(screen.getByRole('heading', { name: 'Нашата история' })).toBeTruthy();
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(book().querySelector('time, blockquote, figure')).toBeNull();
  expect(
    screen.queryByRole('button', { name: /Музика|Тестов звук/ }),
  ).toBeNull();

  click(start);
  expect(
    screen.queryByRole('button', { name: /Музика|Тестов звук/ }),
  ).toBeNull();
  expect(document.activeElement).toBe(button('Пауза'));
  const chapters = within(
    screen.getByRole('list', { name: 'Глави на албума' }),
  );
  expect(chapters.getAllByRole('listitem')).toHaveLength(6);
  expect(
    chapters.getByText('Глава 1').parentElement?.getAttribute('aria-current'),
  ).toBe('step');
  const rail = within(
    screen.getByRole('navigation', { name: 'Разлистване на албума' }),
  );
  expect(rail.getAllByRole('button')).toEqual([
    button('Назад'),
    button('Напред'),
  ]);
  const pages = {
    note: ['2019-03-29', '29 март 2019', 'Здравей!', '', ['a01-note']],
    walk: [
      '2019-04-16',
      '16 април 2019',
      '16 април 2019',
      'След училище се разходихме. Изпратих те до вкъщи.',
      [],
    ],
    kiss: [
      '2019-05-15',
      '15 май 2019',
      '15 май 2019',
      'Целунахме се за първи път. От този ден сме заедно.',
      [],
    ],
    portrait: ['2019-06', 'Юни 2019', 'Рожденият ти ден', '', ['a01-portrait']],
    pair: [
      '2019-06',
      'Юни 2019',
      'Рожденият ти ден',
      '',
      ['a01-portrait', 'a01-cake'],
    ],
  } as const;
  let position = 0;

  for (const [from, to, interval, scene, turning] of [
    [0, 1400, 'c01-cover.open', 'cover', true],
    [1400, 3000, 'c01-p01-note.land', 'note', false],
    [3000, 10_000, 'c01-p01-note.read', 'note', false],
    [10_000, 11_000, 'c01-p01-note.turn', 'note', true],
    [11_000, 18_000, 'c01-p02-walk.read', 'walk', false],
    [18_000, 18_800, 'c01-p02-walk.turn', 'walk', true],
    [18_800, 25_500, 'c01-p03-kiss.read', 'kiss', false],
    [25_500, 26_500, 'c01-p03-kiss.turn', 'kiss', true],
    [26_500, 31_500, portrait, 'portrait', false],
    [31_500, 37_800, cake, 'pair', false],
    [37_800, 40_800, pair, 'pair', false],
    [40_800, 41_600, 'c01-p04-birthday.turn', 'pair', true],
  ] as const) {
    const samples = turning ? [from, (from + to) / 2, to - 1] : [from, to - 1];
    for (const at of samples) {
      advance(at - position);
      position = at;
      expect(main().dataset.storyInterval, `at ${at} ms`).toBe(interval);
      expect(book().dataset.storyTurn).toBe(turning ? interval : undefined);
      expect(button('Пауза')).toBeTruthy();

      if (scene === 'cover') {
        expect(book().dataset.book).toBe('opening');
        expect(book().querySelector('time, blockquote, figure')).toBeNull();
        continue;
      }

      const [dateTime, date, heading, caption, prints] = pages[scene];
      const leaf = page();
      expect(book().querySelectorAll('time')).toHaveLength(1);
      expect(leaf.querySelector('time')).toMatchObject({
        dateTime,
        textContent: date,
      });
      expect(within(leaf).getByRole('heading', { name: heading })).toBeTruthy();
      expect(leaf.querySelector('p')?.textContent ?? '').toBe(caption);
      expect(assets()).toEqual(prints);
      expect(leaf.querySelector('img, video, [role="img"]')).toBeNull();
      if (scene === 'note') {
        expect(within(leaf).getByRole('blockquote').textContent).toBe(
          'Здравей\nС.',
        );
      }
      if (interval === cake) {
        expect(
          leaf.querySelector('[data-role="hero"]')?.getAttribute('data-asset'),
        ).toBe('a01-cake');
      }
    }
  }

  advance(1);
  expect(screen.getByRole('status').textContent).toBe('Край на първа глава');
  expect(book().dataset.book).toBe('open');
  expect(book().dataset.storyTurn).toBeUndefined();
  expect(book().textContent).toBe('Б·С');
  expect(within(book()).queryByRole('article')).toBeNull();
  expect(assets()).toEqual([]);
  expect(button('Напред').getAttribute('aria-disabled')).toBe('true');
  advance(60_000);
  expect(screen.getByRole('status').textContent).toBe('Край на първа глава');
  expect(book().textContent).toBe('Б·С');
  expect(createAudio).not.toHaveBeenCalled();
});

it('opens populated spreads from the primary cover action without starting cinematic playback', async () => {
  const resolveImage = vi.fn((id: string) => ({
    src: `/${id}.webp`,
    width: 480,
    height: 640,
  }));
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: true }),
  );
  renderPreview({ resolveLocalImage: resolveImage });
  expect(resolveImage).not.toHaveBeenCalled();
  const agent = createAgent();
  const browse = 'Отвори албума';
  expect(button(browse).classList.contains('button-primary')).toBe(true);
  expect(button(start).classList.contains('button-primary')).toBe(false);
  await act(async () => {
    expect(
      (await agent.act({ steps: [{ ref: browse, action: 'press' }] })).ok,
    ).toBe(true);
  });
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Здравей!' }),
  );
  const note = screen.getByRole('img', {
    name: 'Зелена училищна бележка с две сгъвки.',
  });
  expect(note.getAttribute('src')).toBe('/a01-note.webp');
  expect(note.closest('[data-book-side="left"]')).toBeTruthy();
  expect(
    screen
      .getByRole('heading', { name: '16 април 2019' })
      .closest('[data-book-side="right"]'),
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: sound })).toBeNull();
  fireEvent.error(note);
  expect(
    Array.from(
      screen.getByRole('blockquote').children,
      (line) => line.textContent,
    ),
  ).toEqual(['Здравей', 'С.']);
  click('Напред');
  expect(
    screen
      .getByRole('heading', { name: '15 май 2019' })
      .closest('[data-book-side="left"]'),
  ).toBeTruthy();
  expect(
    screen
      .getByRole('heading', { name: 'Рожденият ти ден' })
      .closest('[data-book-side="right"]'),
  ).toBeTruthy();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(document.activeElement).toBe(button(browse));
  expect(book().dataset.book).toBe('closed');
});

it('can show the review note and recover its exact transcript after an image failure', () => {
  const advance = renderPreview({
    resolveLocalImage: (id) => ({
      src: `/${id}.webp`,
      width: 1050,
      height: 700,
    }),
  });
  click(start);
  advance(3000);
  const note = screen.getByRole('img', {
    name: 'Зелена училищна бележка с две сгъвки.',
  });
  expect(note.getAttribute('src')).toBe('/a01-note.webp');
  fireEvent.error(note);
  expect((note as HTMLImageElement).hidden).toBe(true);
  expect(within(page()).getByRole('blockquote').textContent).toBe(
    'Здравей\nС.',
  );
});

it('syncs a supplied score to the 31.5-second cake cue after opt-in and releases it on exit', async () => {
  const audio = document.createElement('audio');
  let paused = true;
  const mutedAtPlay: boolean[] = [];
  vi.spyOn(audio, 'paused', 'get').mockImplementation(() => paused);
  vi.spyOn(audio, 'play').mockImplementation(async () => {
    mutedAtPlay.push(audio.muted);
    paused = false;
  });
  vi.spyOn(audio, 'pause').mockImplementation(() => {
    paused = true;
  });
  vi.spyOn(audio, 'load').mockImplementation(() => undefined);
  vi.stubGlobal('Audio', function () {
    return audio;
  });
  const release = vi.fn();
  const resolveScore = vi.fn(() => ({ src: '/score.ogg', release }));
  const advance = renderPreview({ resolveScore });
  click(start);
  advance(3000);
  expect(button(sound).getAttribute('aria-pressed')).toBe('false');
  expect(mutedAtPlay).toEqual([]);
  await act(async () => {
    click(sound);
  });
  expect(button(sound).getAttribute('aria-pressed')).toBe('true');
  expect(resolveScore).toHaveBeenCalledWith('a01-score');
  expect(mutedAtPlay).toEqual([true]);
  expect(audio.paused).toBe(true);

  advance(28_499);
  expect(page().dataset.beat).toBe(portrait);
  expect(mutedAtPlay).toEqual([true]);
  expect(audio.paused).toBe(true);
  await act(async () => advance(1));
  expect(page().dataset.beat).toBe(cake);
  expect(mutedAtPlay).toEqual([true, false]);
  expect(audio.paused).toBe(false);
  expect(audio.currentTime).toBe(0);

  advance(10_100);
  expect(audio.paused).toBe(true);
  click('Отначало');
  expect(book().dataset.book).toBe('opening');
  expect(button(sound).getAttribute('aria-pressed')).toBe('true');
  advance(31_499);
  expect(audio.paused).toBe(true);
  expect(page().dataset.beat).toBe(portrait);
  await act(async () => advance(1));
  expect(mutedAtPlay).toEqual([true, false, false]);
  expect(audio.paused).toBe(false);

  fireEvent.keyDown(button('Пауза'), { key: 'Escape' });
  expect(document.activeElement).toBe(button(start));
  expect(book().dataset.book).toBe('closed');
  expect(audio.paused).toBe(true);
  expect(release).toHaveBeenCalledOnce();
  advance(60_000);
  expect(book().dataset.book).toBe('closed');
  expect(mutedAtPlay).toEqual([true, false, false]);
});

it('pauses mid-turn, resumes the unspent time, and preserves play intent on page navigation', () => {
  const advance = renderPreview();
  click(start);
  advance(10_400);
  click('Пауза');
  advance(60_000);
  expect(book().dataset.storyTurn).toBe('c01-p01-note.turn');
  expect(screen.getByRole('status').textContent).toBe('Обръщането е на пауза');
  expect(screen.queryByText('16 април 2019')).toBeNull();

  click('Продължи');
  advance(599);
  expect(book().dataset.storyTurn).toBe('c01-p01-note.turn');
  advance(1);
  expect(page().dataset.beat).toBe('c01-p02-walk.read');
  fireEvent.keyDown(button('Пауза'), { key: 'ArrowRight' });
  expect(page().dataset.beat).toBe('c01-p03-kiss.read');
  advance(6700);
  expect(book().dataset.storyTurn).toBe('c01-p03-kiss.turn');

  click('Пауза');
  click('Напред');
  const landed = page();
  expect(landed.dataset.beat).toBe(portrait);
  expect(landed.hasAttribute('data-settled')).toBe(true);
  click('Напред');
  advance(60_000);
  expect(page().dataset.beat).toBe(portrait);
  fireEvent.keyDown(button('Продължи'), { key: 'ArrowLeft' });
  expect(page().dataset.beat).toBe('c01-p03-kiss.read');
  expect(page().hasAttribute('data-settled')).toBe(true);
  expect(
    screen.queryByRole('button', { name: 'Разгледай снимките' }),
  ).toBeNull();
});

it('recovers the last birthday page from completion and resumes from the inspected portrait', () => {
  const advance = renderPreview();
  click(start);
  advance(41_600);
  click('Към снимките');
  expect(page().dataset.beat).toBe(pair);
  expect(page().hasAttribute('data-settled')).toBe(true);
  expect(screen.getByRole('status').textContent).toBe('Страница 4 от 4');

  click('Разгледай снимките');
  const close = button('Затвори прегледа');
  const inspection = within(
    screen.getByRole('region', { name: 'Преглед на снимките' }),
  );
  expect(document.activeElement).toBe(close);
  expect(inspection.getByRole('status').textContent).toContain('Снимка 2 от 2');
  expect(
    page().querySelector('[data-inspected]')?.getAttribute('data-asset'),
  ).toBe('a01-cake');
  expect(button('Следваща снимка').getAttribute('aria-disabled')).toBe('true');

  fireEvent.keyDown(close, { key: 'ArrowLeft' });
  advance(60_000);
  expect(inspection.getByRole('status').textContent).toContain('Снимка 1 от 2');
  expect(
    page().querySelector('[data-inspected]')?.getAttribute('data-asset'),
  ).toBe('a01-portrait');
  expect(assets()).toEqual(['a01-portrait']);
  expect(button('Предишна снимка').getAttribute('aria-disabled')).toBe('true');
  click('Следваща снимка');
  expect(inspection.getByRole('status').textContent).toContain(
    'готовата торта',
  );
  click('Предишна снимка');
  fireEvent.keyDown(close, { key: 'Escape' });
  expect(document.activeElement).toBe(button('Разгледай снимките'));
  expect(page().querySelector('[data-inspected]')).toBeNull();
  expect(assets()).toEqual(['a01-portrait']);

  click('Продължи');
  advance(4999);
  expect(page().dataset.beat).toBe(portrait);
  advance(1);
  expect(page().dataset.beat).toBe(cake);
  click('Затвори албума');
  expect(document.activeElement).toBe(button(start));
});

it('registers named UI SDK controls that an agent can use to start and pause the preview', async () => {
  const agent = createAgent();
  const advance = renderPreview();

  for (const label of [start, 'Пауза']) {
    expect(
      agent.snapshot().find((entry) => entry.label === label)?.actions,
    ).toContain('press');
    await act(async () => {
      const result = await agent.act({
        steps: [{ ref: label, action: 'press' }],
      });
      expect(result.ok, result.error?.message).toBe(true);
    });
  }

  advance(41_600);
  expect(book().dataset.book).toBe('opening');
  expect(button('Продължи')).toBeTruthy();
});

it('plays Chapter 2 independently and recovers every photograph at its authored beat', () => {
  const createAudio = vi.fn();
  vi.stubGlobal('Audio', createAudio);
  const advance = renderPreview({
    album: reunionReviewAlbum,
    firstChapterNumber: 2,
  });
  click(start);
  expect(
    screen.getByText('Глава 2').parentElement?.getAttribute('aria-current'),
  ).toBe('step');
  expect(assets()).toEqual(['a02-birthday-close', 'a02-birthday-portrait']);
  advance(2200);
  expect(
    page().querySelector('[data-role="hero"]')?.getAttribute('data-asset'),
  ).toBe('a02-cake');
  click('Пауза');
  click('Разгледай снимките');
  const selected = () =>
    page().querySelector('[data-inspected]')?.getAttribute('data-asset');
  expect(selected()).toBe('a02-cake');
  click('Предишна снимка');
  expect(selected()).toBe('a02-birthday-portrait');
  click('Предишна снимка');
  expect(selected()).toBe('a02-birthday-close');
  click('Затвори прегледа');
  click('Продължи');

  advance(7000);
  expect(page().dataset.beat).toBe('c02-p02-reunion.apart');
  expect(assets()).toEqual([]);
  expect(page().querySelector('time')).toBeNull();
  advance(3000);
  expect(page().querySelector('time')?.dateTime).toBe('2020-04');
  expect(assets()).toEqual(['a02-snow']);
  click('Пауза');
  click('Разгледай снимките');
  expect(selected()).toBe('a02-snow');
  click('Затвори прегледа');
  click('Продължи');
  advance(7799);
  expect(book().dataset.storyTurn).toBe('c02-p02-reunion.turn');
  advance(1);
  expect(page().querySelector('time')?.dateTime).toBe('2020-05');
  expect(assets()).toEqual(['a02-forehead', 'a02-hearts', 'a02-pizza']);
  advance(5700);
  expect(page().querySelector('time')).toBeNull();
  expect(within(page()).getByText('Моят бал')).toBeTruthy();
  advance(3899);
  expect(book().dataset.storyTurn).toBe('c02-p03-may.turn');
  advance(1);
  expect(main().dataset.storyStatus).toBe('completed');
  click('Към снимките');
  click('Разгледай снимките');
  expect(selected()).toBe('a02-prom');
  click('Предишна снимка');
  expect(selected()).toBe('a02-pizza');
  click('Предишна снимка');
  expect(selected()).toBe('a02-hearts');
  click('Предишна снимка');
  expect(selected()).toBe('a02-forehead');
  expect(page().dataset.beat).toBe('c02-p03-may.stay');
  expect(createAudio).not.toHaveBeenCalled();
});

it('preserves both neighboring turn boundaries on one timeline', () => {
  const [chapterOne, chapterTwo] = consecutiveReviewAlbum.chapters;
  const [birthday, snow, may] = chapterTwo.pages;
  const sequence = {
    ...consecutiveReviewAlbum,
    endpaperTurn: undefined,
    chapters: [
      chapterOne,
      {
        ...chapterTwo,
        pages: [birthday, snow, { ...may, turn: reunionOutgoingTurn }],
      },
      {
        id: 'synthetic-c03',
        title: 'Тестова страница след втора глава',
        pages: [
          {
            id: 'synthetic-after-reunion',
            beats: [
              {
                id: 'synthetic-after-reunion.hold',
                durationMs: 1000,
                composition: { layout: 'text' },
                reducedMotion: 'still',
              },
            ],
          },
        ],
      },
    ],
  } satisfies StoryAlbum;
  const timeline = compileTimeline(sequence);
  expect(timeline.chapters.slice(0, 2)).toEqual([
    { id: 'c01', startMs: 0, endMs: 41_600 },
    { id: 'c02', startMs: 41_600, endMs: 69_000 },
  ]);
  expect(timeline.audioCues.map(({ positionMs }) => positionMs)).toEqual([
    31_500,
  ]);
  const advance = renderPreview({ album: sequence });
  click(start);
  advance(41_599);
  expect(book().dataset.storyTurn).toBe('c01-p04-birthday.turn');
  expect(assets()).toEqual(['a01-portrait', 'a01-cake']);
  advance(1);
  expect(page().dataset.beat).toBe('c02-p01-birthday.portraits');
  advance(27_399);
  expect(book().dataset.storyTurn).toBe('c02-p03-may.turn');
  expect(assets()).toEqual([
    'a02-forehead',
    'a02-hearts',
    'a02-pizza',
    'a02-prom',
  ]);
  advance(1);
  expect(page().dataset.beat).toBe('synthetic-after-reunion.hold');
  click('Пауза');
  click('Назад');
  expect(page().dataset.beat).toBe('c02-p03-may.stay');
  expect(main().dataset.storyStatus).toBe('paused');
});

it('plays the five Chapter 3 pages silently and holds the two Rila photographs in order', () => {
  const createAudio = vi.fn();
  vi.stubGlobal('Audio', createAudio);
  const advance = renderPreview({
    album: firstsReviewAlbum,
    firstChapterNumber: 3,
  });
  const timeline = compileTimeline(firstsReviewAlbum);
  expect(timeline.chapters).toEqual([{ id: 'c03', startMs: 0, endMs: 51_000 }]);
  expect(timeline.pages.map(({ startMs }) => startMs)).toEqual([
    0, 8600, 18_200, 26_800, 37_400,
  ]);
  const anchors = [
    [10_900, 'a03-snowman'],
    [20_800, 'a03-prom-portrait'],
    [28_500, 'a03-sand-initials'],
    [32_000, 'a03-musala-hands'],
    [40_600, 'a03-rila-facing'],
    [44_600, 'a03-rila-lakeward'],
  ] as const;
  click(start);
  expect(
    screen.getByText('Глава 3').parentElement?.getAttribute('aria-current'),
  ).toBe('step');
  let position = 0;
  for (const [at, photoId] of anchors) {
    advance(at - position);
    expect(assets()).toEqual([photoId]);
    position = at;
  }
  advance(3999);
  expect(assets()).toEqual(['a03-rila-lakeward']);
  advance(1);
  expect(assets()).toEqual(['a03-malyovitsa']);
  advance(1799);
  expect(main().dataset.storyStatus).toBe('playing');
  advance(1);
  expect(book().dataset.storyTurn).toBe('c03-p05-rila.turn');
  advance(600);
  expect(main().dataset.storyStatus).toBe('completed');
  expect(createAudio).not.toHaveBeenCalled();
});

it('recovers all 36 Chapter 3 photographs individually from the actual paused player', () => {
  renderPreview({ album: firstsReviewAlbum });
  const timeline = compileTimeline(firstsReviewAlbum);
  const recovered = [];
  click(start);
  click('Пауза');
  for (const [index, { id }] of timeline.pages.entries()) {
    const positions = timeline.photoPositions.filter(
      ({ pageId }) => pageId === id,
    );
    click('Разгледай снимките');
    for (const [photoIndex, { assetId, beatId }] of positions.entries()) {
      if (photoIndex) click('Следваща снимка');
      const selected = page().querySelector('[data-inspected]');
      expect(selected?.getAttribute('data-asset')).toBe(assetId);
      expect(page().dataset.beat).toBe(beatId);
      recovered.push(assetId);
    }
    click('Затвори прегледа');
    if (index < timeline.pages.length - 1) click('Напред');
  }
  expect(recovered).toHaveLength(36);
  expect(new Set(recovered)).toEqual(
    new Set(firstsReviewAlbum.assets.map(({ id }) => id)),
  );
});

it('opens the actual Chapter 3 after Chapter 2 and can turn into a future page on the same timeline', () => {
  const [opening, reunion, firsts] = reviewThroughFirsts.chapters;
  const sequence = {
    ...reviewThroughFirsts,
    endpaperTurn: undefined,
    chapters: [
      opening,
      reunion,
      {
        ...firsts,
        pages: firsts.pages.map((page, index) =>
          index === firsts.pages.length - 1
            ? { ...page, turn: firstsOutgoingTurn }
            : page,
        ),
      },
      {
        id: 'synthetic-c04',
        title: 'Тестова страница след трета глава',
        pages: [
          {
            id: 'synthetic-after-firsts',
            beats: [
              {
                id: 'synthetic-after-firsts.hold',
                durationMs: 1000,
                composition: { layout: 'text' },
                reducedMotion: 'still',
              },
            ],
          },
        ],
      },
    ],
  } satisfies StoryAlbum;
  const timeline = compileTimeline(sequence);
  expect(timeline.chapters.slice(0, 3)).toEqual([
    { id: 'c01', startMs: 0, endMs: 41_600 },
    { id: 'c02', startMs: 41_600, endMs: 69_000 },
    { id: 'c03', startMs: 69_000, endMs: 120_000 },
  ]);
  expect(timeline.audioCues.map(({ positionMs }) => positionMs)).toEqual([
    31_500,
  ]);
  const advance = renderPreview({ album: sequence });
  click(start);
  advance(68_999);
  expect(book().dataset.storyTurn).toBe('c02-p03-may.turn');
  expect(assets()).toContain('a02-prom');
  advance(1);
  expect(page().dataset.beat).toBe('c03-p01-devin.trails');
  advance(50_999);
  expect(book().dataset.storyTurn).toBe('c03-p05-rila.turn');
  expect(assets()).toEqual(['a03-malyovitsa']);
  advance(1);
  expect(page().dataset.beat).toBe('synthetic-after-firsts.hold');
  click('Пауза');
  click('Назад');
  expect(page().dataset.beat).toBe('c03-p05-rila.kutra');
  expect(main().dataset.storyStatus).toBe('paused');
});

it('plays the standalone 40-second travel chapter silently and gives Paris its full hold', () => {
  const createAudio = vi.fn();
  vi.stubGlobal('Audio', createAudio);
  const advance = renderPreview({
    album: travelReviewAlbum,
    firstChapterNumber: 4,
  });
  click(start);
  expect(assets()).toEqual(['a04-window']);
  expect(within(page()).getByText('Януари 2023')).toBeTruthy();
  advance(4000);
  expect(assets()).toEqual(['a04-clouds']);
  advance(1400);
  expect(assets()).toEqual(['a04-paris']);
  advance(5599);
  expect(assets()).toEqual(['a04-paris']);
  advance(801);
  expect(assets()).toEqual(['a04-naples']);
  expect(within(page()).getByText('През следващите години')).toBeTruthy();
  advance(24_100);
  expect(assets()).toEqual([]);
  expect(within(page()).getByText('Септември 2023')).toBeTruthy();
  expect(within(page()).getByText(/Тогава започнахме ремонта/)).toBeTruthy();
  advance(3300);
  expect(book().dataset.storyTurn).toBe('c04-p03-echoes.turn');
  advance(800);
  expect(main().dataset.storyStatus).toBe('completed');
  expect(createAudio).not.toHaveBeenCalled();
});

it('recovers all 35 travel photographs separately and resumes the chosen montage beat', () => {
  const advance = renderPreview({ album: travelReviewAlbum });
  const timeline = compileTimeline(travelReviewAlbum);
  const recovered = [];
  click(start);
  for (const [index, { id }] of timeline.pages.entries()) {
    if (index === 1) advance(4700);
    click('Пауза');
    const positions = timeline.photoPositions.filter(
      ({ pageId }) => pageId === id,
    );
    click('Разгледай снимките');
    const currentIndex = positions.findIndex(
      ({ assetId }) =>
        assetId ===
        page().querySelector('[data-inspected]')?.getAttribute('data-asset'),
    );
    for (let previous = currentIndex; previous > 0; previous--) {
      click('Предишна снимка');
    }
    for (const [photoIndex, { assetId, beatId }] of positions.entries()) {
      if (photoIndex) click('Следваща снимка');
      expect(
        page().querySelector('[data-inspected]')?.getAttribute('data-asset'),
      ).toBe(assetId);
      expect(page().dataset.beat).toBe(beatId);
      recovered.push(assetId);
    }
    click('Затвори прегледа');
    click('Продължи');
    expect(page().dataset.beat).toBe(positions.at(-1)?.beatId);
    if (index < timeline.pages.length - 1) click('Напред');
  }
  expect(recovered).toHaveLength(35);
  expect(new Set(recovered)).toEqual(
    new Set(travelReviewAlbum.assets.map(({ id }) => id)),
  );
});

it('keeps the existing chapter ranges and turns from Chapter 3 through travel to a September 2023 test leaf', () => {
  const [paris, journeys, echoes] = travelChapter.pages;
  const sequence = {
    ...reviewThroughTravel,
    endpaperTurn: undefined,
    chapters: [
      ...reviewThroughTravel.chapters.slice(0, -1),
      {
        ...travelChapter,
        pages: [paris, journeys, { ...echoes, turn: travelOutgoingTurn }],
      },
      {
        id: 'test-c05',
        title: 'Вкъщи',
        pages: [
          {
            id: 'test-c05-renovation',
            date: 'Септември 2023',
            beats: [
              {
                id: 'test-c05-renovation.hold',
                durationMs: 1000,
                composition: { layout: 'text' },
                reducedMotion: 'still',
              },
            ],
          },
        ],
      },
    ],
  } as const satisfies StoryAlbum;
  const timeline = compileTimeline(sequence);
  expect(timeline.chapters.slice(0, 4)).toEqual([
    { id: 'c01', startMs: 0, endMs: 41_600 },
    { id: 'c02', startMs: 41_600, endMs: 69_000 },
    { id: 'c03', startMs: 69_000, endMs: 120_000 },
    { id: 'c04', startMs: 120_000, endMs: 160_000 },
  ]);
  expect(timeline.audioCues.map(({ positionMs }) => positionMs)).toEqual([
    31_500,
  ]);
  const advance = renderPreview({ album: sequence });
  click(start);
  advance(119_999);
  expect(book().dataset.storyTurn).toBe('c03-p05-rila.turn');
  expect(assets()).toEqual(['a03-malyovitsa']);
  advance(1);
  expect(assets()).toEqual(['a04-window']);
  advance(39_999);
  expect(book().dataset.storyTurn).toBe('c04-p03-echoes.turn');
  expect(within(page()).getByText(/Тогава започнахме ремонта/)).toBeTruthy();
  expect(within(page()).queryByText('Вкъщи')).toBeNull();
  advance(1);
  expect(page().dataset.beat).toBe('test-c05-renovation.hold');
  expect(within(page()).getByText('Септември 2023')).toBeTruthy();
});

it('opens both manual travel spreads with content on each leaf', () => {
  const advance = renderPreview({
    album: travelReviewAlbum,
    manualAlbum: spreadTravelReview(travelReviewAlbum),
    firstChapterNumber: 4,
  });
  click('Отвори албума');
  const leaves = () => screen.getAllByRole('article');
  expect(leaves()).toHaveLength(2);
  expect(
    within(leaves()[0]).getByRole('heading', { name: 'По-далеч' }),
  ).toBeTruthy();
  expect(
    within(leaves()[1]).getByRole('heading', { name: 'По пътищата' }),
  ).toBeTruthy();
  click('Напред');
  advance(60_000);
  expect(
    within(leaves()[0]).getByRole('heading', { name: 'Още спомени' }),
  ).toBeTruthy();
  expect(
    within(leaves()[1]).getByRole('heading', { name: 'Към дома' }),
  ).toBeTruthy();
  expect(within(leaves()[1]).getByText('Септември 2023')).toBeTruthy();
});
