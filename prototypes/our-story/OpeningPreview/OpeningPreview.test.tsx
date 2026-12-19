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
import { chapterPageReview } from '../chapterPageReview';
import {
  adventuresReviewAlbum,
  reviewThroughAdventures,
} from '../adventuresReviewAlbum';
import {
  homeReviewAlbum,
  reviewThroughHome,
  travelToHomeReview,
} from '../homeReviewAlbum';
import {
  completeReviewAlbum,
  homeToProposalReview,
  proposalReviewAlbum,
} from '../proposalReviewAlbum';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from '../reunionReviewAlbum';
import { reviewThroughTravel, travelReviewAlbum } from '../travelReviewAlbum';
import { OpeningPreview } from './OpeningPreview';
import {
  april,
  devin,
  graduations,
  proms,
  twoWeeks,
} from '@/components/our-story/reunionFilm';
import { projectTravelFilm } from '@/components/our-story/travelFilm';
import {
  adventuresFilmShots,
  projectAdventuresFilm,
} from '@/components/our-story/adventuresFilm';
import type { StoryAlbum } from '@/components/our-story/content';
import { homeOutgoingTurn } from '@/components/our-story/homeChapter';
import { openingAlbumFixture } from '@/components/our-story/openingAlbumFixture';
import { proposalRecapIds } from '@/components/our-story/proposalChapter';
import * as playbackController from '@/components/our-story/playbackController';
import type { PlaybackClock } from '@/components/our-story/playbackController';
import {
  compileTimeline,
  getTotalDuration,
} from '@/components/our-story/timeline';

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const main = () => screen.getByRole('main');
const book = () => main().querySelector<HTMLElement>('[data-book]')!;
const side = (name: 'left' | 'right') =>
  book()?.querySelector<HTMLElement>(`[data-story-side="${name}"]`);
const stage = () =>
  main().querySelector<HTMLElement>('[data-story-proposal-stage]');
const reunion = () =>
  main().querySelector<HTMLElement>('[data-story-reunion-stage]');
const adventures = () =>
  main().querySelector<HTMLElement>('[data-story-adventures-stage]');
const travel = () =>
  main().querySelector<HTMLElement>('[data-story-travel-stage]');
const home = () => main().querySelector<HTMLElement>('[data-story-home-stage]');
const page = () =>
  home() ??
  travel() ??
  stage() ??
  adventures() ??
  reunion() ??
  main().querySelector<HTMLElement>('article[data-first-chapter]') ??
  side('right')?.querySelector<HTMLElement>('article') ??
  within(book()).getByRole('article');
const assets = (
  root: ParentNode = home() ?? travel() ?? reunion() ?? adventures() ?? book(),
) =>
  Array.from(
    root.querySelectorAll(
      'figure[data-asset]:not([data-outgoing], [data-memory-layer])',
    ),
    (figure) => figure.getAttribute('data-asset'),
  );
const start = 'Преживей историята';
const browse = 'Отвори албума';
const sound = 'Музика';
const portrait = 'c01-p04-birthday.portrait';
const cake = 'c01-p04-birthday.cake';
const noteId = 'c01-p01-note';
const birthdayId = 'c01-p04-birthday';
const resolveLocalImage = (id: string) => ({
  src: `/${id}.webp`,
  width: 480,
  height: 640,
});

const firstMemoriesShots = [
  [1400, 'c01.note', 'a01-note'],
  [7900, 'c01.birthdays.sisi', 'a01-portrait'],
  [9500, 'c01.birthdays.sisi-cake', 'a01-cake'],
  [10_950, 'c01.birthdays.sisi-balloons', 'a03-june-birthday'],
  [12_200, 'c01.birthdays.bozhidar', 'a02-cake'],
  [13_800, 'c01.birthdays.bozhidar-close', 'a02-birthday-close'],
  [15_200, 'c01.birthdays.bozhidar-portrait', 'a02-birthday-portrait'],
  [16_800, 'c01.surprises.basket', 'a03-fruit-basket'],
  [19_000, 'c01.surprises.candles', 'a03-candles'],
  [22_000, 'c01.surprises.plate', 'a03-fruit-plate'],
  [25_600, 'c01.holidays.christmas', 'a03-small-tree'],
  [27_200, 'c01.holidays.gifts', 'a01-christmas-gifts'],
  [28_700, 'c01.holidays.first-new-year', 'a01-first-new-year'],
  [30_000, 'c01.holidays.new-year', 'a03-new-year'],
] as const;

const firstMemoriesCaptions = {
  note: 'Анонимната бележка, от която започна всичко',
  birthdays: 'Рождените дни, които празнувахме заедно.',
  surprises: 'Изненадвахме се с любими плодове и вечери на свещи.',
  holidays: 'Коледни подаръци и новогодишни нощи заедно.',
};

// Baseline inventory captured from the previous cut, independent of current authored exports.
const archiveByChapter = [
  ['a01-note', 'a01-portrait', 'a01-cake'],
  [
    'a02-snow',
    'a02-forehead',
    'a02-hearts',
    'a02-pizza',
    'a02-prom',
    'a02-devin-platform',
    'a05-graduation',
    ...[
      'devin-ridge',
      'devin-boardwalk',
      'devin-trail',
      'devin-kiss',
      'devin-tree',
      'devin-lookout',
      'devin-gorge',
      'devin-valley',
      'school-mirror',
      'school-evergreen',
      'prom-portrait',
      'prom-mirror',
      'prom-hands',
      'prom-fountain',
      'prom-rail',
      'diploma',
    ].map((id) => `a03-${id}`),
  ],
  [
    ...[
      'sea-fridge',
      'beach',
      'sand-initials',
      'sea-sunrise',
      'musala-hands',
      'musala-summit',
      'malyovitsa',
      'kutra',
      'zabcheto',
      'rila-facing',
      'rila-lakeward',
      'rock-ledge',
      'february-snow',
      'snowman',
      'snowball',
      'snow-at-night',
      'snow-by-day',
    ].map((id) => `a03-${id}`),
    ...[
      'sea-heart',
      'august-sunrise',
      'sea-surf',
      'sandanski',
      'vihren-summit',
      'vihren-ridges',
      'bezbog',
      'polezhan',
      'lakes-together',
      'haramiyata',
      'ray-hut',
      'cherni-vrah',
      'snowman-2024',
      'snowman-2025',
      'snowman-2026',
    ].map((id) => `a04-${id}`),
  ],
  [
    'window',
    'paris',
    'clouds',
    'naples',
    'vesuvius',
    'pompeii',
    'rome',
    'corfu',
    'barcelona',
    'zadar-together',
    'zadar-sunset',
    'plitvice',
    'milan',
    'lugano',
    'como',
    'zagreb',
    'alpine-heart',
    'bled',
    'venice',
  ].map((id) => `a04-${id}`),
  [
    'a05-kitchen-before',
    'a05-bedroom-before',
    'a05-blue-room',
    'a05-kitchen-after',
    'a05-bedroom-ready',
  ],
  [...proposalRecapIds, 'a06-proposal'],
] as const;

const isolatedChapters = [
  [1, openingAlbumFixture, 22_300],
  [2, reunionReviewAlbum, 57_000],
  [3, adventuresReviewAlbum, 59_900],
  [4, travelReviewAlbum, 35_700],
  [5, homeReviewAlbum, 15_300],
  [6, proposalReviewAlbum, 35_160],
] as const;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function viewport(desktop: boolean, reducedMotion = true) {
  vi.stubGlobal('matchMedia', (media: string) =>
    Object.assign(new EventTarget(), {
      media,
      matches:
        media === '(min-width: 48rem)'
          ? desktop
          : media === '(prefers-reduced-motion: reduce)' && reducedMotion,
    }),
  );
}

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

it.each(isolatedChapters)(
  'keeps the Chapter %i archive inventory in playback and at valid inspection positions',
  (number, album, duration) => {
    const expected = archiveByChapter[number - 1];
    const timeline = compileTimeline(album);
    expect(getTotalDuration(timeline)).toBe(duration);
    expect(
      album.assets
        .filter(({ kind }) => kind !== 'audio')
        .map(({ id }) => id)
        .sort(),
    ).toEqual([...expected].sort());
    const pages = (album as StoryAlbum).chapters.flatMap(
      (chapter) => chapter.pages,
    );
    const beats = pages.flatMap(({ beats }) => beats);
    expect(
      new Set(
        beats.flatMap(
          (beat) =>
            beat.composition.prints?.map(({ assetId }) => assetId) ?? [],
        ),
      ),
    ).toEqual(new Set(expected));
    expect(
      timeline.photoPositions.map(({ assetId }) => assetId).sort(),
    ).toEqual(expected.filter((id) => id !== 'a01-note').sort());
    for (const {
      assetId,
      positionMs,
      beatId,
      pageId,
    } of timeline.photoPositions) {
      expect(
        timeline.intervals.find(({ startMs }) => startMs === positionMs),
      ).toMatchObject({ id: beatId, pageId, kind: 'beat' });
      const beat = pages
        .find(({ id }) => id === pageId)
        ?.beats.find(({ id }) => id === beatId);
      expect(beat?.composition.prints).toContainEqual(
        expect.objectContaining({ assetId, inspect: true }),
      );
    }
  },
);

it('uses the same archive in the combined guest cut with a single closing turn and no standalone text or date cards', () => {
  const archive = new Set(archiveByChapter.flat());
  const album: StoryAlbum = completeReviewAlbum;
  expect(
    new Set(
      album.assets.filter(({ kind }) => kind !== 'audio').map(({ id }) => id),
    ),
  ).toEqual(archive);
  const timeline = compileTimeline(album);
  expect(
    timeline.intervals
      .filter(
        (interval) =>
          interval.kind === 'page-turn' && interval.toPageId === null,
      )
      .map(({ id }) => id),
  ).toEqual(['c06.close']);
  for (const { pages } of album.chapters) {
    for (const page of pages) {
      for (const beat of page.beats) {
        expect(beat.composition.prints?.length, beat.id).toBeGreaterThan(0);
        expect(['text', 'date-card'], beat.id).not.toContain(
          beat.composition.layout,
        );
        expect(
          `${page.title} ${page.caption} ${beat.caption}`,
          beat.id,
        ).not.toMatch(/целув|целунах/i);
      }
    }
  }
  const isolatedPositions = isolatedChapters.flatMap(([, chapter]) =>
    compileTimeline(chapter).photoPositions.map(
      ({ assetId, pageId, beatId }) => ({ assetId, pageId, beatId }),
    ),
  );
  expect(
    timeline.photoPositions.map(({ assetId, pageId, beatId }) => ({
      assetId,
      pageId,
      beatId,
    })),
  ).toEqual(isolatedPositions);
});

it.each([false, true])(
  'plays the 22.3-second opening with no early reveal (desktop: %s)',
  (desktop) => {
    viewport(desktop, false);
    const createAudio = vi.fn();
    vi.stubGlobal('Audio', createAudio);
    const advance = renderPreview();

    advance(60_000);
    expect(book().dataset.book).toBe('closed');
    expect(
      screen.getByRole('heading', { name: 'Нашата история' }),
    ).toBeTruthy();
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
    expect(
      within(
        screen.getByRole('navigation', { name: 'Разлистване на албума' }),
      ).getAllByRole('button'),
    ).toEqual([button('Назад'), button('Напред')]);

    let position = 0;
    for (const [from, to, interval, rightPrint, leftPrint, turning] of [
      [0, 1400, 'c01-cover.open', null, null, true],
      [1400, 3000, `${noteId}.land`, 'a01-note', 'a01-note', false],
      [3000, 10_000, `${noteId}.read`, 'a01-note', 'a01-note', false],
      [10_000, 11_000, `${noteId}.turn`, 'a01-note', 'a01-note', true],
      [11_000, 16_000, portrait, 'a01-portrait', 'a01-note', false],
      [16_000, 22_300, cake, 'a01-cake', 'a01-portrait', false],
    ] as const) {
      for (const at of turning
        ? [from, (from + to) / 2, to - 1]
        : [from, to - 1]) {
        advance(at - position);
        position = at;
        expect(main().dataset.storyInterval, `at ${at} ms`).toBe(interval);
        expect(book().dataset.storyTurn).toBe(turning ? interval : undefined);
        expect(button('Пауза')).toBeTruthy();
        if (!rightPrint) {
          expect(book().dataset.book).toBe('opening');
          expect(assets()).toEqual([]);
          continue;
        }
        expect(assets(page())).toEqual([rightPrint]);
        if (desktop) {
          expect(side('left')).toBeTruthy();
          expect(assets(side('left')!)).toEqual([leftPrint]);
          expect(assets(side('right')!)).toEqual([rightPrint]);
        } else {
          expect(within(book()).getAllByRole('article')).toEqual([page()]);
        }
        const note = rightPrint === 'a01-note';
        expect(page().querySelector('time')).toMatchObject({
          dateTime: note ? '2019-03-29' : '2019-06',
          textContent: note ? '29 март 2019' : 'Юни 2019',
        });
        expect(
          within(page()).getByRole('heading', {
            name: note ? 'Здравей!' : 'Рожденият ден на Сиси',
          }),
        ).toBeTruthy();
        if (note)
          expect(within(page()).getByRole('blockquote').textContent).toBe(
            'Здравей\nС.',
          );
      }
    }

    advance(1);
    expect(main().dataset.storyStatus).toBe('completed');
    expect(book().dataset.book).toBe('open');
    expect(book().dataset.storyTurn).toBeUndefined();
    expect(button('Напред').getAttribute('aria-disabled')).toBe('true');
    advance(60_000);
    expect(assets(page())).toEqual(['a01-cake']);
    if (desktop) expect(assets(side('left')!)).toEqual(['a01-portrait']);
    expect(createAudio).not.toHaveBeenCalled();
  },
);

it('opens the two desktop spreads from the primary cover action with no playback or early media requests', async () => {
  viewport(true);
  const resolveImage = vi.fn(resolveLocalImage);
  renderPreview({ resolveLocalImage: resolveImage });
  expect(resolveImage).not.toHaveBeenCalled();
  const agent = createAgent();
  expect(button(browse).classList.contains('button-primary')).toBe(true);
  expect(button(start).classList.contains('button-primary')).toBe(false);
  await act(async () => {
    expect(
      (await agent.act({ steps: [{ ref: browse, action: 'press' }] })).ok,
    ).toBe(true);
  });
  const leaves = () => screen.getAllByRole('article');
  const printSources = () =>
    leaves().map((leaf) =>
      Array.from(leaf.querySelectorAll('img'), (image) =>
        image.getAttribute('src'),
      ),
    );
  expect(leaves().map(({ dataset }) => dataset.storyPage)).toEqual([
    noteId,
    noteId,
  ]);
  expect(leaves().map(({ dataset }) => dataset.pageView)).toEqual([
    'whole-note',
    'note-detail',
  ]);
  expect(
    leaves().map(
      (leaf) => leaf.closest<HTMLElement>('[data-book-side]')?.dataset.bookSide,
    ),
  ).toEqual(['left', 'right']);
  expect(printSources()).toEqual([['/a01-note.webp'], ['/a01-note.webp']]);
  expect(leaves()[0].contains(document.activeElement)).toBe(true);
  expect(screen.queryByRole('button', { name: /Музика|Пауза/ })).toBeNull();
  const detail = within(leaves()[1]);
  fireEvent.error(leaves()[1].querySelector('img')!);
  expect(
    Array.from(
      detail.getByRole('blockquote').children,
      (line) => line.textContent,
    ),
  ).toEqual(['Здравей', 'С.']);

  click('Напред');
  expect(leaves().map(({ dataset }) => dataset.storyPage)).toEqual([
    birthdayId,
    birthdayId,
  ]);
  expect(printSources()).toEqual([['/a01-portrait.webp'], ['/a01-cake.webp']]);
  expect(button('Напред').disabled).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(document.activeElement).toBe(button(browse));
  expect(book().dataset.book).toBe('closed');
});

it('recovers the exact transcript when the cinematic note image fails on a phone', () => {
  viewport(false);
  const advance = renderPreview({ resolveLocalImage });
  click(start);
  advance(3000);
  const note = screen.getByRole<HTMLImageElement>('img', {
    name: 'Зелена училищна бележка с две сгъвки.',
  });
  expect(note.getAttribute('src')).toBe('/a01-note.webp');
  fireEvent.error(note);
  expect(note.hidden).toBe(true);
  expect(within(page()).getByRole('blockquote').textContent).toBe(
    'Здравей\nС.',
  );
});

it('syncs a supplied score to the 16.0-second cake cue after opt-in and releases it on exit', async () => {
  viewport(false);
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

  advance(12_999);
  expect(page().dataset.beat).toBe(portrait);
  expect(mutedAtPlay).toEqual([true]);
  expect(audio.paused).toBe(true);
  await act(async () => advance(1));
  expect(page().dataset.beat).toBe(cake);
  expect(mutedAtPlay).toEqual([true, false]);
  expect(audio.paused).toBe(false);
  expect(audio.currentTime).toBe(0);

  advance(6300);
  expect(audio.paused).toBe(true);
  click('Отначало');
  expect(book().dataset.book).toBe('opening');
  expect(button(sound).getAttribute('aria-pressed')).toBe('true');
  advance(15_999);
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
  viewport(false, false);
  const advance = renderPreview();
  click(start);
  advance(10_400);
  click('Пауза');
  advance(60_000);
  expect(book().dataset.storyTurn).toBe(`${noteId}.turn`);
  expect(screen.getByRole('status').textContent).toBe('Обръщането е на пауза');
  expect(assets(page())).toEqual(['a01-note']);
  click('Продължи');
  advance(599);
  expect(book().dataset.storyTurn).toBe(`${noteId}.turn`);
  advance(1);
  expect(page().dataset.beat).toBe(portrait);

  fireEvent.keyDown(button('Пауза'), { key: 'ArrowLeft' });
  expect(page().dataset.beat).toBe(`${noteId}.land`);
  advance(1600);
  expect(page().dataset.beat).toBe(`${noteId}.read`);
  click('Пауза');
  click('Напред');
  expect(page().dataset.beat).toBe(portrait);
  expect(page().hasAttribute('data-settled')).toBe(true);
  click('Напред');
  advance(60_000);
  expect(page().dataset.beat).toBe(portrait);
  fireEvent.keyDown(button('Продължи'), { key: 'ArrowLeft' });
  expect(page().dataset.beat).toBe(`${noteId}.land`);
  expect(page().hasAttribute('data-settled')).toBe(true);
  expect(
    screen.queryByRole('button', { name: 'Разгледай снимките' }),
  ).toBeNull();
});

it('recovers the final page from completion and resumes from the inspected portrait', () => {
  viewport(false);
  const advance = renderPreview();
  click(start);
  advance(22_300);
  expect(page().dataset.beat).toBe(cake);

  click('Разгледай снимките');
  const close = button('Затвори прегледа');
  const inspection = within(
    screen.getByRole('region', { name: 'Преглед на снимките' }),
  );
  const selected = () =>
    page().querySelector('[data-inspected]')?.getAttribute('data-asset');
  expect(document.activeElement).toBe(close);
  expect(inspection.getByRole('status').textContent).toContain('Снимка 2 от 2');
  expect(selected()).toBe('a01-cake');
  expect(button('Следваща снимка').getAttribute('aria-disabled')).toBe('true');

  fireEvent.keyDown(close, { key: 'ArrowLeft' });
  advance(60_000);
  expect(inspection.getByRole('status').textContent).toContain('Снимка 1 от 2');
  expect(selected()).toBe('a01-portrait');
  expect(assets(page())).toEqual(['a01-portrait']);
  expect(button('Предишна снимка').getAttribute('aria-disabled')).toBe('true');
  click('Следваща снимка');
  expect(inspection.getByRole('status').textContent).toContain(
    'готовата торта',
  );
  click('Предишна снимка');
  fireEvent.keyDown(close, { key: 'Escape' });
  expect(document.activeElement).toBe(button('Разгледай снимките'));
  expect(selected()).toBeUndefined();
  expect(assets(page())).toEqual(['a01-portrait']);

  click('Продължи');
  advance(4999);
  expect(page().dataset.beat).toBe(portrait);
  advance(1);
  expect(page().dataset.beat).toBe(cake);
  click('Затвори албума');
  expect(document.activeElement).toBe(button(start));
});

it('registers Bulgarian UI SDK controls that an agent can use to start and pause the preview', async () => {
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
  advance(60_000);
  expect(book().dataset.book).toBe('opening');
  expect(button('Продължи')).toBeTruthy();
});

it.each([
  [
    2,
    reunionReviewAlbum,
    [
      [0, 7000, 'a02-snow'],
      [7000, 9350, 'a02-hearts'],
      [9350, 11000, 'a02-pizza'],
      [11000, 14000, 'a02-forehead'],
      [14000, 16400, 'a02-prom'],
      [16400, 19000, 'a03-prom-fountain'],
      [19000, 21000, 'a03-prom-mirror'],
      [21000, 22800, 'a03-prom-rail'],
      [22800, 25000, 'a03-prom-portrait'],
      [25000, 28000, 'a03-prom-hands'],
      [28000, 29600, 'a03-school-mirror'],
      [29600, 31200, 'a03-school-evergreen'],
      [31200, 34350, 'a03-diploma'],
      [34350, 37400, 'a05-graduation'],
      [37400, 40400, 'a03-devin-boardwalk'],
      [40400, 42000, 'a03-devin-ridge'],
      [42000, 43600, 'a03-devin-trail'],
      [43600, 45100, 'a03-devin-kiss'],
      [45100, 46900, 'a03-devin-tree'],
      [46900, 48500, 'a03-devin-lookout'],
      [48500, 49800, 'a03-devin-gorge'],
      [49800, 52600, 'a03-devin-valley'],
      [52600, 57000, 'a02-devin-platform'],
    ],
    'a02-devin-platform',
  ],
  [
    3,
    adventuresReviewAlbum,
    [
      [0, 5000, 'a03-musala-hands'],
      [8000, 11000, 'a03-sand-initials'],
      [15000, 17400, 'a04-sea-heart'],
      [17400, 20400, 'a04-sandanski'],
      [32500, 36800, 'a04-vihren-ridges'],
      [36800, 38500, 'a03-rila-facing'],
      [38500, 40200, 'a03-rila-lakeward'],
      [49300, 50800, 'a03-snowman'],
      [53000, 54500, 'a04-snowman-2024'],
      [55900, 59900, 'a03-snow-at-night'],
    ],
    'a03-snow-at-night',
  ],
  [
    4,
    travelReviewAlbum,
    [
      [0, 3400, 'a04-window'],
      [3400, 5200, 'a04-clouds'],
      [5200, 9000, 'a04-paris'],
      [9000, 10200, 'a04-naples'],
      [30850, 35700, 'a04-alpine-heart'],
    ],
    'a04-alpine-heart',
  ],
  [
    5,
    homeReviewAlbum,
    [
      [0, 2450, 'a05-bedroom-before'],
      [2450, 4260, 'a05-blue-room'],
      [4260, 6900, 'a05-kitchen-before'],
      [6900, 8950, 'a05-kitchen-after'],
      [8950, 10600, 'a05-bedroom-before'],
      [10600, 15300, 'a05-bedroom-ready'],
    ],
    'a05-bedroom-ready',
  ],
] as const)(
  'plays Chapter %i silently, protecting the authored photo holds through completion',
  (number, album, holds, finalAsset) => {
    viewport(false);
    const createAudio = vi.fn();
    vi.stubGlobal('Audio', createAudio);
    const advance = renderPreview({ album, firstChapterNumber: number });
    click(start);
    const chapter: StoryAlbum['chapters'][number] = album.chapters[0];
    const progress =
      chapter.pages[0].desktopSpread === 'chapter'
        ? button(`Отначало: ${chapter.title}`)
        : screen.getByText(`Глава ${number}`).parentElement;
    expect(progress?.getAttribute('aria-current')).toBe('step');
    let position = 0;
    for (const [from, to, photoId] of holds) {
      advance(from - position);
      expect(assets(page()), `at ${from} ms`).toContain(photoId);
      if (photoId === 'a02-snow') {
        expect(
          within(page()).getByText(
            'Беше прекрасно да се видим отново след месец разделени заради ковид',
          ),
        ).toBeTruthy();
      }
      if (photoId === 'a02-prom')
        expect(page().querySelector('time')).toBeNull();
      advance(to - from - 1);
      expect(assets(page()), `at ${to - 1} ms`).toContain(photoId);
      expect(book()?.dataset.storyTurn).toBeUndefined();
      expect(main().dataset.storyStatus).toBe('playing');
      position = to - 1;
    }
    advance(1);
    expect(main().dataset.storyStatus).toBe('completed');
    advance(60_000);
    expect(assets(page())).toContain(finalAsset);
    expect(createAudio).not.toHaveBeenCalled();
  },
);

it.each(isolatedChapters)(
  'recovers every Chapter %i photograph individually from the paused player',
  (number, album) => {
    viewport(false);
    const advance = renderPreview({ album });
    const timeline = compileTimeline(
      projectAdventuresFilm(projectTravelFilm(album)),
    );
    const recovered: string[] = [];
    click(start);
    if (number === 1) advance(1400);
    for (const [index, { id }] of timeline.pages.entries()) {
      click('Пауза');
      const positions = timeline.photoPositions.filter(
        ({ pageId }) => pageId === id,
      );
      if (positions.length) {
        const selected = () =>
          page().querySelector('[data-inspected]')?.getAttribute('data-asset');
        click('Разгледай снимките');
        const currentIndex = positions.findIndex(
          ({ assetId }) => assetId === selected(),
        );
        expect(currentIndex).toBeGreaterThanOrEqual(0);
        for (let previous = currentIndex; previous > 0; previous--)
          click('Предишна снимка');
        for (const [photoIndex, { assetId, beatId }] of positions.entries()) {
          if (photoIndex) click('Следваща снимка');
          expect(selected()).toBe(assetId);
          expect(page().dataset.beat).toBe(beatId);
          recovered.push(assetId);
        }
        click('Затвори прегледа');
      }
      click('Продължи');
      if (positions.length)
        expect(page().dataset.beat).toBe(
          number === 2 || number === 4 || number === 5
            ? positions[0].beatId
            : positions.at(-1)?.beatId,
        );
      if (index < timeline.pages.length - 1) click('Напред');
    }
    expect([...new Set(recovered)].sort()).toEqual(
      archiveByChapter[number - 1].filter((id) => id !== 'a01-note').sort(),
    );
  },
);

it('compiles exact combined chapter ranges and the cue, counting only turns with actual destinations', () => {
  const albums = [
    consecutiveReviewAlbum,
    reviewThroughAdventures,
    reviewThroughTravel,
    reviewThroughHome,
    completeReviewAlbum,
  ];
  for (const [index, album] of albums.entries()) {
    const timeline = compileTimeline(album);
    const end = [80_100, 140_800, 177_100, 193_200, 229_160][index];
    expect(getTotalDuration(timeline)).toBe(end);
    expect(timeline.chapters).toEqual([
      { id: 'c01', startMs: 0, endMs: 23_100 },
      { id: 'c02', startMs: 23_100, endMs: index === 0 ? end : 80_900 },
      ...(index > 0
        ? [{ id: 'c03', startMs: 80_900, endMs: index === 1 ? end : 141_400 }]
        : []),
      ...(index > 1
        ? [{ id: 'c04', startMs: 141_400, endMs: index === 2 ? end : 177_900 }]
        : []),
      ...(index > 2
        ? [{ id: 'c05', startMs: 177_900, endMs: index === 3 ? end : 194_000 }]
        : []),
      ...(index > 3 ? [{ id: 'c06', startMs: 194_000, endMs: end }] : []),
    ]);
    expect(
      timeline.audioCues.map(({ cue, positionMs }) => [cue.id, positionMs]),
    ).toEqual([['q01-score-in', 16_000]]);
    expect(timeline.intervals.at(-1)?.kind).toBe(
      index === 4 ? 'page-turn' : 'beat',
    );
  }
  const { photoPositions } = compileTimeline(reviewThroughTravel);
  const at = (positionMs: number) =>
    photoPositions
      .filter((position) => position.positionMs === positionMs)
      .map(({ assetId }) => assetId);
  expect(at(11_000)).toEqual(['a01-portrait']);
  expect(at(16_000)).toEqual(['a01-cake']);
  expect(at(23_100)).toEqual(['a02-snow']);
  expect(at(30_100)).toEqual(['a02-hearts']);
  expect(at(112_000)).toEqual(['a03-rila-facing']);
  expect(at(115_200)).toEqual(['a03-rila-lakeward']);
  expect(at(143_700)).toEqual(['a04-paris']);
});

it('keeps populated desktop cinematic sides through all settled beats without exposing future photos', () => {
  viewport(true, false);
  const advance = renderPreview({ album: completeReviewAlbum });
  const timeline = compileTimeline(
    projectAdventuresFilm(projectTravelFilm(completeReviewAlbum)),
  );
  const seen = new Set<string | null>();
  click(start);
  let position = 0;
  for (const interval of timeline.intervals) {
    if (interval.kind === 'opening') continue;
    advance(interval.startMs - position);
    position = interval.startMs;
    expect(main().dataset.storyInterval).toBe(interval.id);
    if (interval.chapterId === 'c06') {
      const current = (home() ?? stage())!;
      expect(current).toBeTruthy();
      for (const print of current.querySelectorAll('[data-memory-layer]'))
        expect(seen.has(print.getAttribute('data-asset'))).toBe(true);
      for (const asset of assets(current)) seen.add(asset);
      expect(current.textContent?.includes('15 май 2027')).toBe(
        interval.id === 'c06-p01-proposal.anniversary' ||
          interval.id === 'c06.close',
      );
      continue;
    }
    if (interval.chapterId === 'c02') {
      expect(reunion()).toBeTruthy();
      expect(book()).toBeNull();
      const current = assets(reunion()!);
      if (interval.kind === 'beat') {
        expect(page().dataset.beat).toBe(interval.id);
        for (const asset of current) seen.add(asset);
      } else {
        expect(current).toEqual(['a02-devin-platform']);
      }
      continue;
    }
    if (home()) {
      expect(page().dataset.beat).toBe(
        interval.kind === 'beat'
          ? interval.id
          : interval.chapterId === 'c04'
            ? 'c04.alpine-heart'
            : 'c05.bedroom-comparison',
      );
      if (interval.id === 'c05.unfinished-rooms') {
        advance(1300);
        position += 1300;
      }
      for (const asset of assets()) seen.add(asset);
      continue;
    }
    if (travel()) {
      if (interval.kind === 'beat') {
        expect(page().dataset.beat).toBe(interval.id);
        for (const photo of timeline.photoPositions.filter(
          (p) => p.beatId === interval.id,
        )) {
          advance(photo.positionMs - position);
          position = photo.positionMs;
          expect(assets()).toContain(photo.assetId);
          seen.add(photo.assetId);
        }
      } else
        expect(assets()).toEqual([
          interval.id === 'c03.turn' ? 'a03-snow-at-night' : 'a04-alpine-heart',
        ]);
      continue;
    }
    if (interval.chapterId === 'c03') {
      expect(adventures()).toBeTruthy();
      expect(book()).toBeNull();
      if (interval.kind === 'beat') {
        expect(page().dataset.beat).toBe(interval.id);
        for (const photo of timeline.photoPositions.filter(
          ({ beatId }) => beatId === interval.id,
        )) {
          advance(photo.positionMs - position);
          position = photo.positionMs;
          expect(
            page()
              .querySelector('[data-role=primary]')
              ?.getAttribute('data-asset'),
          ).toBe(photo.assetId);
          seen.add(photo.assetId);
        }
      } else expect(assets()).toEqual(['a03-snow-at-night']);
      continue;
    }
    expect(side('left'), interval.id).toBeTruthy();
    expect(side('right'), interval.id).toBeTruthy();
    const right = assets(side('right')!);
    const left = assets(side('left')!);
    if (['c03', 'c04', 'c05'].includes(interval.chapterId) && !left.length) {
      expect(
        side('left')?.querySelector('article > p')?.textContent,
      ).toBeTruthy();
    } else {
      expect(left.length, interval.id).toBeGreaterThan(0);
    }
    expect(right.length, interval.id).toBeGreaterThan(0);
    if (interval.kind === 'beat') {
      expect(page().dataset.beat).toBe(interval.id);
      for (const asset of right) seen.add(asset);
      if (['c03', 'c05'].includes(interval.chapterId)) {
        const activeBeat = completeReviewAlbum.chapters
          .find(({ id }) => id === interval.chapterId)
          ?.pages[0].beats.find(({ id }) => id === interval.id);
        for (const asset of left) {
          expect(
            activeBeat?.composition.prints?.some(
              ({ assetId }) => assetId === asset,
            ),
          ).toBe(true);
          seen.add(asset);
        }
      }
    } else {
      expect(book().dataset.storyTurn).toBe(
        interval.chapterId === 'c01' ? interval.id : undefined,
      );
      expect(
        right.every((asset) => seen.has(asset)),
        interval.id,
      ).toBe(true);
    }
    expect(
      left.every((asset) => seen.has(asset)),
      interval.id,
    ).toBe(true);
    expect(book().textContent?.includes('15 май 2027')).toBe(false);
  }
  expect(seen).toEqual(new Set(archiveByChapter.flat()));
  advance(getTotalDuration(timeline) - position);
  expect(main().dataset.storyStatus).toBe('completed');
  expect(book().dataset.storyFinished).toBe('true');
  expect(screen.getByRole('heading', { name: 'До нашето „Да!“' })).toBeTruthy();
});

it.each([false, true])(
  'turns through the travel archive from the window to the heart and into the pink bedroom (desktop: %s)',
  (desktop) => {
    viewport(desktop);
    const title = travelReviewAlbum.chapters[0].title;
    renderPreview({ album: chapterPageReview(completeReviewAlbum) });
    click(browse);
    click(`Отначало: ${title}`);
    const prints = () =>
      Array.from(
        main().querySelectorAll('[data-memory] button[data-asset]:enabled'),
        (el) => el.getAttribute('data-asset'),
      );
    const seen = [];
    for (const [index, names] of [
      ['window'],
      ['clouds', 'paris'],
      ['naples', 'vesuvius'],
      ['pompeii', 'rome'],
      ['corfu', 'barcelona'],
      ['zadar-sunset', 'zadar-together', 'plitvice'],
      ['milan', 'lugano', 'como'],
      ['zagreb', 'bled', 'venice'],
      ['alpine-heart'],
    ].entries()) {
      if (index) click('Напред');
      expect(
        screen.getByText(`Разтвор ${index + 1} от 9. Глава 4 от 6.`),
      ).toBeTruthy();
      expect(
        screen.getByLabelText('Страница ' + (49 + index * 2)),
      ).toBeTruthy();
      expect(screen.queryByLabelText('Следваща снимка или група')).toBeNull();
      expect(prints()).toEqual(names.map((name) => 'a04-' + name));
      seen.push(...prints());
    }
    expect(seen.sort()).toEqual([...archiveByChapter[3]].sort());
    click('Напред');
    expect(prints()).toEqual(['a05-bedroom-before']);
    click('Назад');
    expect(prints()).toEqual(['a04-alpine-heart']);
    click(`Отначало: ${title}`);
    expect(prints()).toEqual(['a04-window']);
  },
);

it.each([false, true])(
  'reads the four home spreads through to the proposal and back (desktop: %s)',
  (desktop) => {
    viewport(desktop);
    renderPreview({ album: chapterPageReview(completeReviewAlbum) });
    click(browse);
    click('Отначало: Нашият дом');
    const pages = () =>
      Array.from(main().querySelectorAll('[data-memory]'), (page) =>
        Array.from(
          page.querySelectorAll('button[data-asset]:enabled'),
          (print) => print.getAttribute('data-asset'),
        ),
      );
    expect(screen.getByText('Септември 2023')).toBeTruthy();
    expect(
      screen.getByText(
        'Сиси, още сред голите стени „вкъщи“ вече означаваше „при теб“.',
      ),
    ).toBeTruthy();
    const spreads = [
      [[], ['a05-bedroom-before']],
      [['a05-bedroom-before', 'a05-blue-room'], ['a05-kitchen-before']],
      [['a05-kitchen-before'], ['a05-kitchen-after']],
      [['a05-bedroom-before'], ['a05-bedroom-ready']],
    ];
    for (const [index, prints] of spreads.entries()) {
      if (index) click('Напред');
      expect(pages()).toEqual(prints);
      expect(
        screen.getByText(`Разтвор ${index + 1} от 4. Глава 5 от 6.`),
      ).toBeTruthy();
      expect(
        screen.getByLabelText('Страница ' + (67 + index * 2)),
      ).toBeTruthy();
      if (index === 2) expect(screen.getByText('Декември 2023')).toBeTruthy();
      if (index >= 2)
        expect(
          Array.from(main().querySelectorAll('[data-location]'), (el) =>
            el.getAttribute('data-location'),
          ),
        ).toEqual(['Преди ремонта', 'След ремонта']);
    }
    click('Напред');
    expect(pages()).toEqual([[], ['a06-proposal']]);
    click('Назад');
    expect(pages()).toEqual(spreads[3]);
  },
);

it('turns from the actual travel chapter into home and back with pause preserved', () => {
  viewport(false);
  const advance = renderPreview({ album: reviewThroughHome });
  click(start);
  advance(177_099);
  expect(page().dataset.beat).toBe('c04.alpine-heart');
  expect(page().querySelector('p')?.style.visibility).toBe('hidden');
  advance(800);
  expect(main().dataset.storyInterval).toBe('c04.turn');
  expect(home()?.dataset.turn).toBe('c04.turn');
  expect(assets(page())).toContain('a04-alpine-heart');
  expect(within(page()).queryByText('Нашият дом')).toBeNull();
  advance(1);
  expect(page().dataset.beat).toBe('c05.kitchen-before');
  expect(within(page()).getByText(/^Сиси, още сред голите стени/)).toBeTruthy();
  click('Пауза');
  click('Назад');
  expect(page().dataset.beat).toBe('c04.window');
  expect(main().dataset.storyStatus).toBe('paused');
  click('Напред');
  expect(page().dataset.beat).toBe('c05.kitchen-before');
  expect(main().dataset.storyStatus).toBe('paused');
});

it('turns from home through all 40 unique reprises, then holds the proposal and closes on the wedding countdown', () => {
  viewport(true, false);
  const album = completeReviewAlbum;
  const advance = renderPreview({ album });
  click(start);
  advance(188_900);
  expect(assets(page())).toEqual(['a05-bedroom-before', 'a05-bedroom-ready']);
  advance(4300);
  expect(main().dataset.storyInterval).toBe(homeOutgoingTurn.id);
  expect(home()?.dataset.turn).toBe('c05.turn');
  advance(800);
  const chapterStart = 194_000;
  let position = chapterStart;
  const recap = compileTimeline(album).photoPositions.filter(
    ({ chapterId, assetId }) =>
      chapterId === 'c06' && assetId !== 'a06-proposal',
  );
  expect(new Set(recap.map(({ assetId }) => assetId)).size).toBe(40);
  for (const { positionMs, assetId } of recap) {
    advance(positionMs - position);
    position = positionMs;
    expect(assets(page())).toEqual([assetId]);
    expect(page().querySelector('time')).toBeNull();
  }
  advance(chapterStart + 25_260 - position);
  expect(page().dataset.transition).toBe('dissolve');
  expect(assets(page())).toEqual(['a06-proposal']);
  expect(page().querySelector('time')).toBeNull();
  advance(4400);
  expect(page().querySelector('time')?.dateTime).toBe('2026-07-26');
  const finalCopy = /15 май 2019.*15 май 2027.*точно осем години/;
  expect(page().textContent).toMatch(finalCopy);
  advance(4100);
  expect(book().dataset.storyTurn).toBe('c06.close');
  click('Пауза');
  expect(
    screen.queryByRole('button', { name: 'Разгледай снимките' }),
  ).toBeNull();
  advance(5000);
  expect(book().dataset.storyFinished).toBeUndefined();
  click('Продължи');
  advance(1400);
  expect(main().dataset.storyStatus).toBe('completed');
  expect(book().dataset.storyFinished).toBe('true');
  expect(main().querySelector('[data-story-album-exit]')).toBeNull();
  expect(
    book().querySelector('time[datetime="2027-05-15T17:00:00+03:00"]'),
  ).toBeTruthy();
  advance(60_000);
  expect(book().dataset.storyFinished).toBe('true');
  click('Назад');
  expect(assets(page())).toEqual(['a06-proposal']);
  expect(main().dataset.storyStatus).toBe('paused');
  click('Продължи');
  advance(9900);
  click('Отначало');
  expect(book().dataset.storyFinished).toBeUndefined();
});

it('holds four recap stills in reduced motion and can inspect the fast frames', () => {
  viewport(false, true);
  const advance = renderPreview({
    album: proposalReviewAlbum,
    firstChapterNumber: 6,
  });
  click(start);
  advance(1000);
  expect(assets(page())).toEqual([proposalRecapIds[0]]);
  advance(8000);
  expect(assets(page())).toEqual([proposalRecapIds[10]]);
  click('Пауза');
  click('Разгледай снимките');
  expect(
    page().querySelector('[data-inspected]')?.getAttribute('data-asset'),
  ).toBe(proposalRecapIds[11]);
  click('Следваща снимка');
  expect(assets(page())).toEqual([proposalRecapIds[12]]);
});

it('browses Chapter 6 manually and opens the same countdown from the proposal', () => {
  viewport(false);
  renderPreview({ album: proposalReviewAlbum, firstChapterNumber: 6 });
  click(browse);
  const prints = () =>
    Array.from(
      main().querySelectorAll('[data-memory] button[data-asset]'),
      (el) => el.getAttribute('data-asset'),
    );
  expect(prints()).toEqual(['a06-proposal']);
  expect(main().querySelector('time')?.dateTime).toBe('2026-07-26');
  expect(main().textContent).toContain('15 май 2019');
  expect(main().textContent).toContain('15 май 2027');
  expect(screen.queryByText('Следваща снимка или група')).toBeNull();
  click('Последна страница');
  expect(prints()).toEqual([]);
  expect(main().textContent).toContain('Следващата ни глава');
  expect(screen.getByRole('heading', { name: 'До нашето „Да!“' })).toBeTruthy();
  expect(main().querySelectorAll('[role=timer]')).toHaveLength(1);
  expect(main().querySelector('time')?.textContent).toContain('15 май 2027');
  expect(main().querySelector('time')?.textContent).toContain('17:00');
  click('Обратно към предложението');
  expect(prints()).toEqual(['a06-proposal']);
});

it('preserves all 14 first-memory shots, 13 inspection positions, and the later chapter starts', () => {
  const standalone = compileTimeline(chapterPageReview(openingAlbumFixture));
  expect(getTotalDuration(standalone)).toBe(32_400);
  expect(
    standalone.intervals.map(({ id, startMs, endMs }) => [id, startMs, endMs]),
  ).toEqual([
    ['c01-cover.open', 0, 1400],
    ...firstMemoriesShots.map(([start, id], index) => [
      id,
      start,
      firstMemoriesShots[index + 1]?.[0] ?? 32_400,
    ]),
  ]);
  const inspectionPositions = firstMemoriesShots.slice(1);
  expect(
    standalone.photoPositions.map(({ positionMs, beatId, assetId }) => [
      positionMs,
      beatId,
      assetId,
    ]),
  ).toEqual(inspectionPositions);

  const timeline = compileTimeline(chapterPageReview(completeReviewAlbum));
  expect(getTotalDuration(timeline)).toBe(239_260);
  expect(
    timeline.audioCues.map(({ cue, positionMs }) => [cue.id, positionMs]),
  ).toEqual([['q01-score-in', 7900]]);
  expect(timeline.pages.map(({ id, startMs }) => [id, startMs])).toEqual([
    ['c01', 1400],
    ['c02', 33_200],
    ['c03', 91_000],
    ['c04', 151_500],
    ['c05', 188_000],
    ['c06', 204_100],
  ]);
  expect(
    timeline.intervals.find(({ startMs }) => startMs === 32_400),
  ).toMatchObject({
    kind: 'page-turn',
    endMs: 33_200,
    pageId: 'c01',
    toPageId: 'c02',
  });
});

it('settles the cover before the theater handoff and follows the paused position', () => {
  viewport(true, false);
  const advance = renderPreview({
    album: chapterPageReview(openingAlbumFixture),
  });
  click(start);
  const spread = book();
  const layer = spread.closest<HTMLElement>('[aria-hidden=true]')!;
  const theaterPrint = main().querySelector(
    '[data-first-chapter] [data-asset]',
  );

  advance(450);
  expect(
    parseFloat(spread.style.getPropertyValue('--opening-paper-angle')),
  ).toBeLessThan(-2);
  expect(
    Number(spread.style.getPropertyValue('--opening-shadow')),
  ).toBeGreaterThan(0.5);
  advance(360);
  expect(spread.style.getPropertyValue('--open-spread')).toBe('1');
  expect(layer.style.opacity).toBe('1');
  expect(assets(spread)).toEqual(['a01-note']);
  advance(70);
  expect(spread.style.getPropertyValue('--opening-paper-angle')).toBe('0deg');
  expect(spread.style.getPropertyValue('--opening-sheet-rise')).toBe('0px');
  expect(layer.style.opacity).toBe('1');
  const printDissolve = Number(main().style.getPropertyValue('--screen-print'));
  expect(printDissolve).toBeGreaterThan(0);
  expect(printDissolve).toBeLessThan(1);
  advance(280);
  expect(main().style.getPropertyValue('--paper-print')).toBe('0');
  expect(main().style.getPropertyValue('--screen-print')).toBe('1');
  expect(Number(layer.style.opacity)).toBeGreaterThan(0);
  expect(Number(layer.style.opacity)).toBeLessThan(1);

  click('Пауза');
  const pausedOpacity = layer.style.opacity;
  advance(2_000);
  expect(layer.style.opacity).toBe(pausedOpacity);
  click('Продължи');
  advance(240);
  expect(layer.isConnected).toBe(false);
  expect(main().dataset.storyInterval).toBe('c01.note');
  expect(book().querySelector('[data-asset]')).toBe(theaterPrint);
});

it.each([
  ['desktop', true, false],
  ['phone', false, false],
  ['reduced motion', false, true],
] as const)(
  'plays every Chapter 1 shot exactly on its cut and holds the final mirror (%s)',
  (_, desktop, reducedMotion) => {
    viewport(desktop, reducedMotion);
    const advance = renderPreview({
      album: chapterPageReview(openingAlbumFixture),
    });
    click(start);
    advance(1399);
    expect(book().dataset.book).toBe('opening');
    expect(assets()).toEqual(reducedMotion ? [] : ['a01-note']);
    advance(1);
    const heading = screen.getByRole('heading', { name: 'Първи спомени' });
    expect(screen.getByRole('blockquote').textContent).toBe('Здравей\nС.');

    let position = 1400;
    const seen = new Set<string>();
    for (const [index, [startMs, id, asset]] of firstMemoriesShots.entries()) {
      const endMs = firstMemoriesShots[index + 1]?.[0] ?? 32_400;
      seen.add(asset);
      for (const at of [startMs, endMs - 1]) {
        advance(at - position);
        position = at;
        expect(page().dataset.beat, `at ${at} ms`).toBe(id);
        expect(assets().filter((item) => item && !seen.has(item))).toEqual([]);
        expect(
          page().querySelector(
            `figure[data-asset="${asset}"]:not([data-wide-only], [data-outgoing])`,
          ),
          `primary print at ${at} ms`,
        ).toBeTruthy();
        expect(page().style.getPropertyValue('--frame-reveal')).toBe('1');
        expect(screen.getByRole('heading', { name: 'Първи спомени' })).toBe(
          heading,
        );
        expect(book().dataset.storyTurn).toBeUndefined();
      }
    }
    expect(assets()).toEqual(['a03-new-year']);
    expect(page().style.getPropertyValue('--title')).toBe('0');
    advance(1);
    expect(main().dataset.storyStatus).toBe('completed');
    advance(60_000);
    expect(page().dataset.beat).toBe('c01.holidays.new-year');
    expect(assets()).toContain('a03-new-year');
    expect(book().dataset.storyTurn).toBeUndefined();
    click('Отначало');
    expect(book().dataset.book).toBe('opening');
    expect(assets()).toEqual(reducedMotion ? [] : ['a01-note']);
  },
);

it('opens the two creases in order, holds on pause and lifts the same note off the portrait', () => {
  viewport(true, false);
  const advance = renderPreview({
    album: chapterPageReview(openingAlbumFixture),
    resolveLocalImage,
  });
  click(start);
  advance(2600);
  const note = page().querySelector<HTMLElement>('[data-asset="a01-note"]')!;
  const fold = (axis: string) => Number(note.style.getPropertyValue(axis));
  expect(fold('--across')).toBeGreaterThan(0);
  expect(fold('--across')).toBeLessThan(1);
  expect(fold('--down')).toBe(0);
  expect(page().style.getPropertyValue('--title')).toBe('1');
  click('Пауза');
  const held = note.style.cssText;
  advance(8000);
  expect(note.style.cssText).toBe(held);
  click('Продължи');
  advance(2300);
  expect(fold('--across')).toBe(1);
  expect(fold('--down')).toBeGreaterThan(0);
  expect(fold('--down')).toBeLessThan(1);
  expect(page().style.getPropertyValue('--title')).toBe('0');
  advance(1100);
  expect(fold('--down')).toBe(1);
  advance(2200);
  expect(page().contains(note)).toBe(true);
  expect(fold('--exit')).toBeGreaterThan(0);
  expect(assets()).toEqual(['a01-portrait']);
});

it('times the four captions independently from the picture cuts', () => {
  viewport(false, false);
  const advance = renderPreview({
    album: chapterPageReview(openingAlbumFixture),
  });
  const { note, birthdays, surprises, holidays } = firstMemoriesCaptions;
  click(start);
  let position = 0;
  let basket: Element | null = null;
  for (const [at, caption, opacity] of [
    [1400, note, 1],
    [7899, note, 1],
    [7900, birthdays, 0],
    [8100, birthdays, 1],
    [9500, birthdays, 1],
    [12_199, birthdays, 1],
    [12_200, null, 0],
    [17_399, surprises, 0],
    [17_500, surprises, 0.5],
    [17_600, surprises, 1],
    [21_100, surprises, 1],
    [21_200, surprises, 0.5],
    [21_300, surprises, 0],
    [22_000, null, 0],
    [25_600, holidays, 0],
    [25_800, holidays, 1],
    [29_999, holidays, 1],
    [30_000, null, 0],
  ] as const) {
    advance(at - position);
    position = at;
    const visible = Object.values(firstMemoriesCaptions).flatMap((text) => {
      const values = within(book())
        .queryAllByText(text)
        .map((element) =>
          Number(
            element
              .closest('article')
              ?.style.getPropertyValue('--frame-caption'),
          ),
        );
      const value = Math.max(0, ...values);
      return value > 0 ? [[text, value]] : [];
    });
    expect(visible, `at ${at} ms`).toEqual(opacity ? [[caption, opacity]] : []);
    if (at === 17_399) {
      basket = page().querySelector('[data-asset="a03-fruit-basket"]');
      expect(basket).toBeTruthy();
    }
    if (at === 17_600) {
      expect(page().querySelector('[data-asset="a03-fruit-basket"]')).toBe(
        basket,
      );
    }
  }
});

it('matches forward playback when seeking, freezes the candle move, and cuts to a still plate', () => {
  viewport(false, false);
  const createPlayback = vi.spyOn(playbackController, 'createStoryPlayback');
  const advance = renderPreview({
    album: chapterPageReview(openingAlbumFixture),
    resolveLocalImage,
  });
  const playback = createPlayback.mock.results[0]!.value as ReturnType<
    typeof playbackController.createStoryPlayback
  >;
  const pose = () => ({
    beat: page().dataset.beat,
    assets: assets(page()),
    caption: page().style.getPropertyValue('--frame-caption'),
    reframe: page().style.getPropertyValue('--frame-reframe'),
  });
  click(start);
  advance(17_500);
  const basket = pose();
  advance(1500);
  const roomStart = pose();
  expect(roomStart).toMatchObject({
    beat: 'c01.surprises.candles',
    reframe: '0',
  });
  expect(
    page().querySelector('[data-asset="a03-candles"] [data-reframe]'),
  ).toBeTruthy();
  advance(1500);
  const roomMid = pose();
  expect(Number(roomMid.reframe)).toBeCloseTo(0.5);
  click('Пауза');
  advance(60_000);
  expect(pose()).toEqual(roomMid);
  click('Продължи');
  advance(1000);
  const roomStop = pose();
  expect(roomStop.reframe).toBe('1');
  advance(499);
  expect(pose()).toEqual(roomStop);
  advance(1);
  const plate = pose();
  expect(plate).toMatchObject({ beat: 'c01.surprises.plate', reframe: '0' });
  expect(page().querySelector('[data-reframe]')).toBeNull();
  advance(1800);
  expect(pose()).toEqual(plate);
  advance(6200);
  const mirror = pose();
  expect(mirror.beat).toBe('c01.holidays.new-year');
  click('Пауза');

  for (const [at, expected] of [
    [17_500, basket],
    [19_000, roomStart],
    [20_500, roomMid],
    [21_500, roomStop],
    [22_000, plate],
    [30_000, mirror],
  ] as const) {
    act(() => playback.seek(at));
    expect(pose(), `direct seek to ${at} ms`).toEqual(expected);
    expect(main().dataset.storyStatus).toBe('paused');
  }
});

it.each([false, true])(
  'holds the final mirror through the April turn, then restarts from the chapter dash (reduced motion: %s)',
  async (reducedMotion) => {
    viewport(true, reducedMotion);
    const album = chapterPageReview(completeReviewAlbum);
    const advance = renderPreview({ album, resolveLocalImage });
    const progress = () =>
      within(screen.getByRole('list', { name: 'Глави на албума' }));
    const reunionTitle = { name: 'Отново заедно' };
    click(start);
    advance(32_399);
    expect(assets()).not.toContain('a02-snow');
    expect(book().dataset.storyTurn).toBeUndefined();
    advance(401);
    expect(main().dataset.storyInterval).toMatch(/turn$/);
    expect(book().dataset.storyTurn).toBeUndefined();
    expect(assets()).toContain('a03-new-year');
    expect(assets()).not.toContain('a02-snow');
    expect(screen.queryByRole('heading', reunionTitle)).toBeNull();
    expect(
      progress()
        .getByRole('button', { name: 'Отначало: Първи спомени' })
        .getAttribute('aria-current'),
    ).toBe('step');
    click('Пауза');
    advance(60_000);
    expect(book().dataset.storyTurn).toBeUndefined();
    expect(assets()).toContain('a03-new-year');
    click('Продължи');
    advance(399);
    expect(assets()).toContain('a03-new-year');
    advance(1);
    expect(book()).toBeNull();
    expect(screen.getByRole('heading', reunionTitle)).toBeTruthy();
    expect(assets()).toEqual(['a02-snow']);
    expect(
      progress().getAllByRole('button')[1].getAttribute('aria-current'),
    ).toBe('step');
    click('Пауза');

    const agent = createAgent();
    await act(async () => {
      expect(
        (
          await agent.act({
            steps: [{ ref: 'Отначало: Първи спомени', action: 'press' }],
          })
        ).ok,
      ).toBe(true);
    });
    expect(main().dataset.storyInterval).toBe('c01.note');
    expect(main().dataset.storyStatus).toBe('paused');
    expect(
      progress().getAllByRole('button')[0].getAttribute('aria-current'),
    ).toBe('step');
  },
);

it.each([true, false])(
  'turns the eight reunion spreads into Chapter 3 and back (desktop: %s)',
  async (desktop) => {
    viewport(desktop);
    renderPreview({ album: chapterPageReview(completeReviewAlbum) });
    click(browse);
    const agent = createAgent();
    await act(async () => {
      const result = await agent.act({
        steps: [{ ref: 'Отначало: Отново заедно', action: 'press' }],
      });
      expect(result.ok, result.error?.message).toBe(true);
    });
    const spreads = [
      [[], ['a02-snow']],
      [['a02-forehead'], ['a02-hearts', 'a02-pizza']],
      [['a02-prom'], ['a03-prom-mirror', 'a03-prom-fountain']],
      [['a03-prom-portrait'], ['a03-prom-rail', 'a03-prom-hands']],
      [
        ['a03-school-mirror', 'a03-school-evergreen'],
        ['a03-diploma', 'a05-graduation'],
      ],
      [['a03-devin-boardwalk'], ['a03-devin-ridge', 'a03-devin-trail']],
      [['a03-devin-kiss'], ['a03-devin-tree', 'a03-devin-lookout']],
      [['a03-devin-valley', 'a03-devin-gorge'], ['a02-devin-platform']],
    ];
    const mounted = () =>
      Array.from(main().querySelectorAll('[data-memory]'), (page) =>
        Array.from(
          page.querySelectorAll('button[data-asset]:enabled'),
          (print) => print.getAttribute('data-asset'),
        ),
      );
    for (const [index, pair] of spreads.entries()) {
      if (index) click('Напред');
      expect(mounted()).toEqual(pair);
      expect(screen.queryByLabelText('Следваща снимка или група')).toBeNull();
      expect(
        screen.queryByRole('heading', { name: 'Отново заедно' }) !== null,
      ).toBe(index === 0);
      expect(main().querySelector('[data-memory] p')?.textContent).toBe(
        [
          april,
          twoWeeks,
          proms,
          undefined,
          graduations,
          devin,
          undefined,
          undefined,
        ][index],
      );
      expect(
        screen.getByLabelText('Страница ' + (12 + index * 2)),
      ).toBeTruthy();
    }
    click('Напред');
    expect(screen.getByRole('heading', { name: 'Приключения' })).toBeTruthy();
    click('Назад');
    expect(mounted()).toEqual(spreads.at(-1));
    click('Отначало: Отново заедно');
    expect(mounted()).toEqual(spreads[0]);
  },
);

it.each([true, false])(
  'turns through all 32 adventure prints once and returns from the flight window (desktop: %s)',
  (desktop) => {
    viewport(desktop);
    renderPreview({ album: chapterPageReview(completeReviewAlbum) });
    click(browse);
    click('Отначало: Приключения');
    const printed: string[] = [];
    for (const [index, count] of [1, 3, 3, 2, 3, 4, 4, 4, 4, 3, 1].entries()) {
      if (index) click('Напред');
      const pages = main().querySelectorAll('[data-memory]');
      expect(
        screen.getByText(`Разтвор ${index + 1} от 11. Глава 3 от 6.`),
      ).toBeTruthy();
      expect(
        Array.from(pages, (page) => page.getAttribute('aria-label')),
      ).toEqual([
        'Страница ' + (27 + index * 2),
        'Страница ' + (28 + index * 2),
      ]);
      const prints = main().querySelectorAll<HTMLButtonElement>(
        '[data-memory] button[data-asset]:enabled',
      );
      expect(prints).toHaveLength(count);
      printed.push(...Array.from(prints, (print) => print.dataset.asset!));
      expect(screen.queryByLabelText('Следваща снимка или група')).toBeNull();
    }
    expect(printed[0]).toBe('a03-musala-hands');
    expect(printed.at(-1)).toBe('a03-snow-at-night');
    expect(printed.sort()).toEqual(
      adventuresReviewAlbum.assets.map((asset) => asset.id).sort(),
    );
    click('Напред');
    expect(main().querySelector('[data-asset="a04-window"]')).toBeTruthy();
    click('Назад');
    expect(
      screen
        .getByLabelText('Страница 48')
        .querySelector('[data-asset="a03-snow-at-night"]'),
    ).toBeTruthy();
    click('Отначало: Приключения');
    expect(screen.getByLabelText('Страница 27')).toBeTruthy();
  },
);

it('restores a paused boardwalk frame after inspection and holds the platform until the Chapter 3 cut', () => {
  viewport(false, false);
  const album = chapterPageReview(completeReviewAlbum);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  const advance = renderPreview({ album, resolveLocalImage });
  const playback = create.mock.results[0].value;
  click(start);
  advance(33_200 + 39_800);
  const boardwalk = () => reunion()?.querySelector<HTMLImageElement>('img');
  const pose = boardwalk()?.style.transform;
  expect(pose).toContain('scale(');
  click('Пауза');
  expect(boardwalk()?.style.transform).toBe(pose);
  click('Разгледай снимките');
  expect(boardwalk()?.style.transform).toBe('none');
  click('Следваща снимка');
  expect(assets()).toEqual(['a03-devin-ridge']);
  click('Затвори прегледа');
  expect(playback.getFrame()?.positionMs).toBe(73_000);
  expect(boardwalk()?.style.transform).toBe(pose);
  act(() => playback.seek(90_999));
  expect(assets()).toEqual(['a02-devin-platform']);
  expect(screen.getByRole('heading', { name: 'Отново заедно' })).toBeTruthy();
  act(() => playback.seek(91_000));
  expect(reunion()).toBeNull();
  expect(assets(page())).toContain('a03-musala-hands');
  click('Отначало: Отново заедно');
  expect(assets()).toEqual(['a02-snow']);
  expect(main().dataset.storyStatus).toBe('paused');
});

it('turns five complete spreads, returns from April and restarts at the note', () => {
  viewport(false);
  renderPreview({ album: chapterPageReview(completeReviewAlbum) });
  click(browse);
  expect(screen.getByRole('blockquote').textContent).toBe('Здравей\nС.');
  const prints = () =>
    Array.from(main().querySelectorAll('[data-memory] [data-asset]'), (node) =>
      node.getAttribute('data-asset'),
    );
  const captions = new Set<string>();
  const seen = [];
  for (const [index, count] of [1, 4, 2, 3, 4].entries()) {
    if (index) click('Напред');
    expect(prints()).toHaveLength(count);
    seen.push(...prints());
    expect(screen.queryByLabelText('Следваща снимка или група')).toBeNull();
    for (const caption of Object.values(firstMemoriesCaptions)) {
      if (screen.queryByText(caption)) captions.add(caption);
    }
  }
  expect(seen).toEqual([
    'a01-note',
    'a01-portrait',
    'a03-june-birthday',
    'a01-cake',
    'a02-cake',
    'a02-birthday-close',
    'a02-birthday-portrait',
    'a03-fruit-basket',
    'a03-candles',
    'a03-fruit-plate',
    'a03-small-tree',
    'a01-christmas-gifts',
    'a01-first-new-year',
    'a03-new-year',
  ]);
  expect(captions).toEqual(new Set(Object.values(firstMemoriesCaptions)));
  click('Напред');
  expect(prints()).toEqual(['a02-snow']);
  click('Назад');
  expect(prints()).toEqual(seen.slice(-4));
  click('Отначало: Първи спомени');
  expect(prints()).toEqual(['a01-note']);
});

it('recovers the final mirror and resumes from the previous individually inspectable shot', () => {
  viewport(false);
  const advance = renderPreview({
    album: chapterPageReview(openingAlbumFixture),
  });
  click(start);
  advance(32_400);
  click('Разгледай снимките');
  const close = button('Затвори прегледа');
  const inspection = within(
    screen.getByRole('region', { name: 'Преглед на снимките' }),
  );
  const inspected = () =>
    page().querySelector('[data-inspected]')?.getAttribute('data-asset');
  expect(document.activeElement).toBe(close);
  expect(inspection.getByRole('status').textContent).toContain(
    'Снимка 13 от 13',
  );
  expect(inspected()).toBe('a03-new-year');
  expect(button('Следваща снимка').getAttribute('aria-disabled')).toBe('true');
  fireEvent.keyDown(close, { key: 'ArrowLeft' });
  expect(inspected()).toBe('a01-first-new-year');
  fireEvent.keyDown(close, { key: 'Escape' });
  expect(document.activeElement).toBe(button('Разгледай снимките'));
  expect(inspected()).toBeUndefined();
  click('Продължи');
  advance(1299);
  expect(page().dataset.beat).toBe('c01.holidays.first-new-year');
  advance(1);
  expect(page().dataset.beat).toBe('c01.holidays.new-year');
});

it('seeks to every Adventures sub-shot, preserves an ordinary pause, and closes inspection on the chosen shot', () => {
  viewport(false, false);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  const advance = renderPreview({
    album: adventuresReviewAlbum,
    resolveLocalImage,
  });
  const playback = create.mock.results[0].value;
  click(start);
  const chapter = adventures();
  const starts = adventuresFilmShots.map((s) => s.startMs);
  const primary = () => page().querySelector('[data-role="primary"]');
  const begins = compileTimeline(
    projectAdventuresFilm(adventuresReviewAlbum),
  ).photoPositions.map(({ assetId }) => assetId);
  starts.forEach((start, index) => {
    act(() => playback.seek(start));
    expect(primary()?.getAttribute('data-asset')).toBe(begins[index]);
    if (start < 56200) expect(adventures()).toBe(chapter);
    if (start > 0) {
      act(() => playback.seek(start - 1));
      expect(primary()?.getAttribute('data-asset')).toBe(begins[index - 1]);
    }
  });
  act(() => playback.seek(24300));
  const transform = () => primary()?.getAttribute('style');
  const before = transform();
  click('Пауза');
  advance(500);
  expect(transform()).toEqual(before);
  click('Продължи');
  advance(200);
  expect(transform()).not.toEqual(before);
  act(() => playback.seek(24500));
  click('Пауза');
  click('Разгледай снимките');
  for (let i = 0; i < 6; i++) click('Следваща снимка');
  expect(primary()?.getAttribute('data-asset')).toBe('a04-vihren-ridges');
  click('Затвори прегледа');
  expect(playback.getFrame()?.positionMs).toBe(32_500);
  expect(primary()?.getAttribute('data-asset')).toBe('a04-vihren-ridges');
  click('Продължи');
  advance(4300);
  expect(primary()?.getAttribute('data-asset')).toBe('a03-rila-facing');
});

it('turns the winter picture onto the flight window and cuts to Paris', () => {
  viewport(false);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  renderPreview({ album: chapterPageReview(completeReviewAlbum) });
  const playback = create.mock.results[0].value;
  click(start);
  click('Пауза');
  for (const [at, photo, shot] of [
    [150_899, 'a03-snow-at-night', 'c03.lamp.a03-snow-at-night'],
    [150_900, 'a03-snow-at-night', 'c03.lamp.a03-snow-at-night'],
    [151_499, 'a03-snow-at-night', 'c03.lamp.a03-snow-at-night'],
    [151_500, 'a04-window', 'c04.window'],
    [154_899, 'a04-window', 'c04.window'],
    [154_900, 'a04-clouds', 'c04.clouds'],
  ] as const) {
    act(() => playback.seek(at));
    expect(page().dataset.shot).toBe(shot);
    expect(book()?.dataset.storyTurn).toBeUndefined();
    expect(assets()).toContain(photo);
    if (shot) {
      expect(assets()).toEqual([photo]);
      expect(screen.getByText('Прожекцията е на пауза')).toBeTruthy();
    } else {
      expect(page().querySelector('[data-outgoing]')).toBeNull();
    }
  }
  click('Отначало: Приключения');
  expect(adventures()?.dataset.group).toBe('trail');
  expect(main().dataset.storyStatus).toBe('paused');
});

it('restores a paused Como crop and a turning alpine leaf after browsing another print', () => {
  viewport(false, false);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  renderPreview({
    album: chapterPageReview(completeReviewAlbum),
    resolveLocalImage,
  });
  const playback = create.mock.results[0].value;
  click(start);
  click('Пауза');
  for (const [at, property] of [
    [153650, '--approach'],
    [177390, '--drift'],
    [187570, '--turn'],
  ] as const) {
    act(() => playback.seek(at));
    const pose = page().style.getPropertyValue(property);
    expect(parseFloat(pose)).toBeGreaterThan(0);
    click('Разгледай снимките');
    expect(page().querySelector('[data-inspected]')).toBeTruthy();
    if (property === '--turn')
      expect(page().style.getPropertyValue('--paper')).toBe('0');
    expect(parseFloat(page().style.getPropertyValue(property))).toBe(0);
    click('Предишна снимка');
    click('Затвори прегледа');
    expect(playback.getFrame().positionMs).toBe(at);
    expect(page().style.getPropertyValue(property)).toBe(pose);
  }
});

it('cuts between single rooms and omits the underleaf with reduced motion', () => {
  viewport(false, true);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  renderPreview({ album: chapterPageReview(completeReviewAlbum) });
  const playback = create.mock.results[0].value;
  click(start);
  act(() => playback.seek(187700));
  expect(page().querySelector('[data-role=under]')).toBeNull();
  act(() => playback.seek(188000));
  expect(assets()).toEqual(['a05-bedroom-before']);
  act(() => playback.seek(191000));
  expect(assets()).toEqual(['a05-blue-room']);
  act(() => playback.seek(192300));
  expect(assets()).toEqual(['a05-kitchen-before']);
});

it.each([
  [203300, 204100, 'a01-portrait'],
  [187200, 188000, 'a05-bedroom-before'],
] as const)(
  'keeps the incoming image mounted as the leaf lands at %i',
  (from, to, assetId) => {
    viewport(true, false);
    const create = vi.spyOn(playbackController, 'createStoryPlayback');
    renderPreview({
      album: chapterPageReview(completeReviewAlbum),
      resolveLocalImage,
    });
    const playback = create.mock.results[0].value;
    click(start);
    const image = () =>
      page().querySelector('[data-asset="' + assetId + '"] img');
    act(() => playback.seek(from));
    const under = image();
    expect(under).toBeTruthy();
    expect(under?.closest('[aria-hidden=true]')).toBeTruthy();
    act(() => playback.seek(to));
    expect(image()).toBe(under);
    expect(image()?.closest('[aria-hidden=true]')).toBeNull();
  },
);

it.each([
  [32400, 33200, 'a03-new-year', 'a02-snow'],
  [90200, 91000, 'a02-devin-platform', 'a03-musala-hands'],
  [150900, 151500, 'a03-snow-at-night', 'a04-window'],
] as const)(
  'returns to the bound album and turns into the next chapter at %i',
  (from, to, outgoing, incoming) => {
    viewport(true, false);
    const create = vi.spyOn(playbackController, 'createStoryPlayback');
    const advance = renderPreview({
      album: chapterPageReview(completeReviewAlbum),
      resolveLocalImage,
    });
    const playback = create.mock.results[0].value;
    const paper = () =>
      main().querySelector<HTMLElement>('[data-cinematic-handoff]')!;
    const image = (id: string) =>
      paper().querySelector(`[data-asset="${id}"] img`);
    click(start);
    click('Пауза');
    act(() => playback.seek(from - 750));
    expect(Number(paper().style.getPropertyValue('--paper'))).toBeGreaterThan(
      0,
    );
    expect(image(outgoing)).toBeTruthy();
    act(() => playback.seek((from + to) / 2));
    expect(paper().style.getPropertyValue('--paper')).toBe('1');
    expect(paper().querySelector('[data-album-binding]')).toBeTruthy();
    const angle = paper().style.getPropertyValue('--turn');
    expect(parseFloat(angle)).toBeGreaterThan(0);
    const under = image(incoming);
    expect(under?.closest('[data-under]')).toBeTruthy();
    advance(1000);
    expect(paper().style.getPropertyValue('--turn')).toBe(angle);
    act(() => playback.seek(to));
    expect(image(incoming)).toBe(under);
    expect(under?.closest('[data-under]')).toBeNull();
    act(() => playback.seek(to + 1100));
    expect(paper().style.getPropertyValue('--paper')).toBe('0');
    act(() => playback.seek(from - 750));
    expect(image(outgoing)).toBeTruthy();
  },
);

it('waits for the flight window only on explicit standalone entry and bounds a stalled decode', async () => {
  viewport(false);
  vi.useFakeTimers();
  try {
    const requests: string[] = [];
    vi.stubGlobal(
      'Image',
      class {
        set src(value: string) {
          requests.push(value);
        }
        decode() {
          return new Promise<void>(() => {});
        }
      },
    );
    renderPreview({ album: travelReviewAlbum, resolveLocalImage });
    expect(requests).toEqual([]);
    click(start);
    expect(main().dataset.storyStatus).toBe('preparing');
    expect(requests).toEqual(['/a04-window.webp', '/a04-clouds.webp']);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(main().dataset.storyInterval).toBe('c04.window');
  } finally {
    vi.useRealTimers();
  }
});

it('returns from the alpine heart to the bound album and flips into home in the Chapter 4 preview', () => {
  viewport(true, false);
  const advance = renderPreview({
    album: chapterPageReview(travelToHomeReview),
    firstChapterNumber: 4,
  });
  click(start);
  advance(33999);
  const heart = page().querySelector('[data-asset=a04-alpine-heart]');
  expect(heart).toBeTruthy();
  expect(main().hasAttribute('data-album-light')).toBe(false);
  advance(1351);
  expect(main().hasAttribute('data-album-light')).toBe(true);
  expect(
    page()
      .querySelector('[data-book-side=left] [data-title]')
      ?.getAttribute('data-title'),
  ).toContain('Париж');
  expect(page().style.getPropertyValue('--paper')).toBe('1');
  expect(page().querySelector('[data-album-binding]')).toBeTruthy();
  expect(page().querySelector('h1')?.textContent).toContain('Париж');
  advance(750);
  expect(main().dataset.storyInterval).toBe('c04.turn');
  expect(page().querySelector('[data-asset=a04-alpine-heart]')).toBe(heart);
  expect(parseFloat(page().style.getPropertyValue('--turn'))).toBeGreaterThan(
    70,
  );
  const kitchen = page().querySelector('[data-role=under]');
  expect(kitchen).toBeTruthy();
  advance(400);
  expect(main().dataset.storyInterval).toBe('c05.kitchen-before');
  expect(page().querySelector('[data-role=primary]')).toBe(kitchen);
  expect(page().querySelector('time')?.textContent).toBe('Септември 2023');
  advance(1270);
  expect(main().hasAttribute('data-album-light')).toBe(false);
});

it('crosses the doorway, keeps the kitchen across beats, delays the address and returns the same bedroom to paper', () => {
  viewport(false, false);
  const advance = renderPreview({ album: homeReviewAlbum });
  click(start);
  const print = (id: string) =>
    page().querySelector('[data-asset="' + id + '"]');
  const address = () => page().querySelector('p')!.style.opacity;
  expect(address()).toBe('0');
  expect(page().querySelector('[data-caption]')).toBeNull();
  advance(2300);
  expect(assets()).toEqual(['a05-bedroom-before', 'a05-blue-room']);
  expect(
    parseFloat(page().style.getPropertyValue('--aperture')),
  ).toBeGreaterThan(0);
  advance(4099);
  const kitchen = print('a05-kitchen-before');
  expect(kitchen).toBeTruthy();
  advance(1);
  expect(assets()).toEqual(['a05-kitchen-before', 'a05-kitchen-after']);
  expect(print('a05-kitchen-before')).toBe(kitchen);
  expect(page().querySelector('time')?.dateTime).toBe('2023-12');
  advance(4600);
  expect(address()).toBe('0');
  const bed = print('a05-bedroom-ready');
  expect(bed).toBeTruthy();
  advance(2600);
  expect(address()).toBe('1');
  expect(assets()).toEqual(['a05-bedroom-ready']);
  advance(825);
  expect(page().style.getPropertyValue('--paper')).toBe('0.5');
  advance(875);
  expect(print('a05-bedroom-ready')).toBe(bed);
  expect(page().style.getPropertyValue('--paper')).toBe('1');
  expect(main().dataset.storyStatus).toBe('completed');
  click('Отначало');
  expect(assets()).toEqual(['a05-bedroom-before']);
});

it('recovers the exact frozen home return and hinge after inspection and backward seeks', () => {
  viewport(true, false);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  renderPreview({ album: chapterPageReview(completeReviewAlbum) });
  const playback = create.mock.results[0].value;
  click(start);
  click('Пауза');
  for (const at of [203700, 202425, 191330, 188845]) {
    act(() => playback.seek(at));
    const pose = page().style.cssText;
    click('Разгледай снимките');
    click('Следваща снимка');
    expect(assets()).toHaveLength(1);
    click('Затвори прегледа');
    expect(playback.getFrame().positionMs).toBe(at);
    expect(page().style.cssText).toBe(pose);
  }
});

it('keeps the missing bedroom labelled on the same aperture until the birthday portrait lands', () => {
  viewport(true, false);
  const advance = renderPreview({
    album: chapterPageReview(completeReviewAlbum),
  });
  click(start);
  advance(199000);
  const placeholder = screen.getByRole('img', {
    name: /Готовата розова спалня.*Архивната снимка не е налична/,
  });
  advance(4700);
  expect(page().querySelector('[data-role=primary] span')).toBe(placeholder);
  expect(
    page().querySelector('[data-role=under]')?.closest('[aria-hidden=true]'),
  ).toBeTruthy();
  advance(400);
  expect(assets()).toEqual(['a01-portrait']);
  expect(page().querySelector('p')).toBeNull();
  expect(page().querySelector('h1')?.textContent).toBe('Предложението');
});

it('returns the bedroom pair to the reader and turns directly into Chapter 6 in the Chapter 5 preview', () => {
  viewport(true, false);
  const advance = renderPreview({
    album: chapterPageReview(homeToProposalReview),
    firstChapterNumber: 5,
  });
  click(start);
  advance(13900);
  const bed = page().querySelector('[data-role=primary]');
  expect(main().hasAttribute('data-album-light')).toBe(false);
  advance(1050);
  expect(main().hasAttribute('data-album-light')).toBe(true);
  expect(page().querySelector('[data-album-binding]')).toBeTruthy();
  const facing = page().querySelector('[data-book-side=left]')!;
  expect(facing.querySelector('[data-date]')?.getAttribute('data-date')).toBe(
    'Розовата спалня',
  );
  expect(facing.textContent).toContain('Преди ремонта');
  expect(bed?.textContent).toContain('След ремонта');
  advance(750);
  expect(main().dataset.storyInterval).toBe('c05.turn');
  expect(page().querySelector('[data-role=primary]')).toBe(bed);
  const incoming = page().querySelector('[data-role=under]');
  expect(incoming?.getAttribute('data-asset')).toBe('a01-portrait');
  expect(page().querySelector('[data-title="Предложението"]')).toBeTruthy();
  click('Пауза');
  const angle = page().style.getPropertyValue('--turn');
  advance(1000);
  expect(page().style.getPropertyValue('--turn')).toBe(angle);
  click('Продължи');
  advance(400);
  expect(page().querySelector('[data-role=primary]')).toBe(incoming);
  expect(main().hasAttribute('data-album-light')).toBe(true);
  expect(button('Отначало: Предложението').getAttribute('aria-current')).toBe(
    'step',
  );
  advance(2140);
  expect(main().hasAttribute('data-album-light')).toBe(false);
  expect(page().querySelector('[data-role=primary]')).toBe(incoming);
});

it('reconstructs the snow split, title and intact print on the same paused clock', () => {
  viewport(false, false);
  const create = vi.spyOn(playbackController, 'createStoryPlayback');
  const advance = renderPreview({
    album: reunionReviewAlbum,
    firstChapterNumber: 2,
    resolveLocalImage,
  });
  const playback = create.mock.results[0].value;
  click(start);
  advance(2100);
  click('Пауза');
  const print = () => reunion()!.querySelector('figure')!;
  const title = () => reunion()!.querySelector('h2')!.style.opacity;
  expect(print().hasAttribute('data-split')).toBe(true);
  expect(print().style.getPropertyValue('--gap')).toBe('1');
  expect(title()).toBe('0');
  advance(5000);
  expect(print().style.getPropertyValue('--gap')).toBe('1');
  act(() => playback.seek(3650));
  expect(print().hasAttribute('data-split')).toBe(false);
  expect(print().querySelectorAll('img')).toHaveLength(1);
  act(() => playback.seek(4500));
  expect(title()).toBe('1');
  act(() => playback.seek(6900));
  expect(title()).toBe('0');
  act(() => playback.seek(2100));
  expect(print().style.getPropertyValue('--gap')).toBe('1');
  click('Разгледай снимките');
  expect(print().hasAttribute('data-split')).toBe(false);
  click('Затвори прегледа');
  expect(print().hasAttribute('data-split')).toBe(true);
});

it('keeps the original snow photograph whole in reduced motion', () => {
  viewport(false, true);
  const advance = renderPreview({
    album: reunionReviewAlbum,
    firstChapterNumber: 2,
    resolveLocalImage,
  });
  click(start);
  advance(2000);
  expect(reunion()!.querySelector('[data-split]')).toBeNull();
  expect(reunion()!.querySelector('h2')!.style.opacity).toBe('1');
});
