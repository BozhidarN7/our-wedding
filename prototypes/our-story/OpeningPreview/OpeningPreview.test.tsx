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
import { homeReviewAlbum, reviewThroughHome } from '../homeReviewAlbum';
import {
  completeReviewAlbum,
  proposalReviewAlbum,
} from '../proposalReviewAlbum';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from '../reunionReviewAlbum';
import { reviewThroughTravel, travelReviewAlbum } from '../travelReviewAlbum';
import { OpeningPreview } from './OpeningPreview';
import type { StoryAlbum } from '@/components/our-story/content';
import { homeOutgoingTurn } from '@/components/our-story/homeChapter';
import { openingAlbumFixture } from '@/components/our-story/openingAlbumFixture';
import { proposalRecapIds } from '@/components/our-story/proposalChapter';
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
const page = () =>
  stage() ??
  side('right')?.querySelector<HTMLElement>('article') ??
  within(book()).getByRole('article');
const assets = (root: ParentNode = book()) =>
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
      [7000, 9000, 'a02-forehead'],
      [9000, 14_000, 'a02-pizza'],
      [14_000, 16_400, 'a02-prom'],
      [16_400, 21_200, 'a03-prom-fountain'],
      [21_200, 26_000, 'a03-prom-hands'],
      [26_000, 30_400, 'a03-prom-portrait'],
      [30_400, 33_400, 'a03-school-evergreen'],
      [33_400, 37_400, 'a05-graduation'],
      [37_400, 42_400, 'a03-devin-boardwalk'],
      [42_400, 45_700, 'a03-devin-trail'],
      [45_700, 49_000, 'a03-devin-lookout'],
      [49_000, 54_000, 'a03-devin-valley'],
      [54_000, 57_000, 'a02-devin-platform'],
    ],
    'a03-devin-valley',
  ],
  [
    3,
    adventuresReviewAlbum,
    [
      [3800, 7800, 'a03-sand-initials'],
      [16_200, 20_100, 'a03-musala-hands'],
      [31_100, 34_300, 'a03-rila-facing'],
      [34_300, 35_700, 'a03-rila-lakeward'],
      [44_600, 47_900, 'a03-snowman'],
      [52_200, 56_200, 'a04-snowman-2024'],
      [56_200, 59_900, 'a04-snowman-2026'],
    ],
    'a04-snowman-2026',
  ],
  [
    4,
    travelReviewAlbum,
    [
      [0, 2300, 'a04-window'],
      [2300, 5600, 'a04-paris'],
      [5600, 7100, 'a04-clouds'],
      [7100, 8600, 'a04-naples'],
      [32800, 35700, 'a04-venice'],
    ],
    'a04-venice',
  ],
  [
    5,
    homeReviewAlbum,
    [
      [0, 3000, 'a05-kitchen-before'],
      [3000, 6400, 'a05-blue-room'],
      [6400, 11_000, 'a05-kitchen-after'],
      [11_000, 15_300, 'a05-bedroom-ready'],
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
      expect(book().dataset.storyTurn).toBeUndefined();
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
    const timeline = compileTimeline(album);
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
        expect(page().dataset.beat).toBe(positions.at(-1)?.beatId);
      if (index < timeline.pages.length - 1) click('Напред');
    }
    expect(recovered.sort()).toEqual(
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
  expect(at(30_100)).toEqual(['a02-forehead']);
  expect(at(112_000)).toEqual(['a03-rila-facing']);
  expect(at(115_200)).toEqual(['a03-rila-lakeward']);
  expect(at(143_700)).toEqual(['a04-paris']);
});

it('keeps populated desktop cinematic sides through all settled beats without exposing future photos', () => {
  viewport(true, false);
  const advance = renderPreview({ album: completeReviewAlbum });
  const timeline = compileTimeline(completeReviewAlbum);
  const seen = new Set<string | null>();
  click(start);
  let position = 0;
  for (const interval of timeline.intervals) {
    if (interval.kind === 'opening') continue;
    advance(interval.startMs - position);
    position = interval.startMs;
    expect(main().dataset.storyInterval).toBe(interval.id);
    if (interval.chapterId === 'c06') {
      const current = stage()!;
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
    expect(side('left'), interval.id).toBeTruthy();
    expect(side('right'), interval.id).toBeTruthy();
    const right = assets(side('right')!);
    const left = assets(side('left')!);
    if (
      ['c02', 'c03', 'c04', 'c05'].includes(interval.chapterId) &&
      !left.length
    ) {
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
      expect(book().dataset.storyTurn).toBe(interval.id);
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
  'browses and restarts the nine captioned travel screens on one chapter page (desktop: %s)',
  (desktop) => {
    viewport(desktop);
    const title = travelReviewAlbum.chapters[0].title;
    renderPreview({ album: travelReviewAlbum, firstChapterNumber: 4 });
    click(browse);
    const heading = screen.getByRole('heading', { name: title });
    const captions = new Set<string>();
    for (const [index, asset] of archiveByChapter[3].entries()) {
      if (index) click('Следваща снимка или група');
      expect(assets(main())).toEqual([asset]);
      expect(screen.getByRole('heading', { name: title })).toBe(heading);
      const caption = main().querySelector('article > p');
      expect(caption?.textContent).toBeTruthy();
      captions.add(caption!.textContent!);
    }
    expect(captions.size).toBe(9);
    expect(button('Назад').disabled).toBe(true);
    expect(button('Напред').disabled).toBe(true);
    click(`Отначало: ${title}`);
    expect(assets(main())).toEqual(['a04-window']);
  },
);

it('turns from the actual travel chapter into home and back with pause preserved', () => {
  viewport(false);
  const advance = renderPreview({ album: reviewThroughHome });
  click(start);
  advance(177_099);
  expect(page().dataset.beat).toBe('c04.venice');
  expect(within(page()).getByText(/На мост във Венеция/i)).toBeTruthy();
  advance(800);
  expect(book().dataset.storyTurn).toBe('c04.turn');
  expect(assets(page())).toContain('a04-venice');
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
  expect(book().dataset.storyTurn).toBe(homeOutgoingTurn.id);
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
  for (const [index, id] of proposalRecapIds.entries()) {
    if (index) click('Следваща снимка или група');
    expect(assets(main())).toEqual([id]);
  }
  click('Към предложението');
  expect(main().querySelector('time')?.dateTime).toBe('2026-07-26');
  expect(assets(main())).toEqual(['a06-proposal']);
  expect(main().textContent).toContain('15 май 2019');
  expect(main().textContent).toContain('15 май 2027');
  click('Към задната корица');
  expect(screen.getByRole('heading', { name: 'До нашето „Да!“' })).toBeTruthy();
  click('Обратно към снимката');
  expect(assets(main())).toEqual(['a06-proposal']);
});

it('plays four opening sequences on one page and restarts the six chapters from their dashes', async () => {
  viewport(true);
  const album = chapterPageReview(completeReviewAlbum);
  const timeline = compileTimeline(album);
  expect(getTotalDuration(timeline)).toBe(239_260);
  expect(timeline.audioCues[0]?.positionMs).toBe(7900);
  expect(timeline.pages.map(({ id }) => id)).toEqual([
    'c01',
    'c02',
    'c03',
    'c04',
    'c05',
    'c06',
  ]);

  const advance = renderPreview({ album });
  const progress = () =>
    within(screen.getByRole('list', { name: 'Глави на албума' }));
  const title = () => screen.getByRole('heading', { name: 'Първи спомени' });
  click(start);
  advance(1400);
  const openingHeading = title();
  const captions = new Set<string>();
  let position = 1400;
  for (const interval of timeline.intervals) {
    if (interval.kind !== 'beat' || interval.chapterId !== 'c01') continue;
    advance(interval.startMs - position);
    position = interval.startMs;
    expect(title()).toBe(openingHeading);
    const caption = side('left')?.querySelector('article > p')?.textContent;
    if (caption) captions.add(caption);
  }

  expect(captions.size).toBe(4);
  expect(assets(side('left')!)).toEqual([
    'a03-small-tree',
    'a01-christmas-gifts',
  ]);
  const reunion = timeline.pages[1];
  advance(reunion.startMs - position);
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
});

it('keeps the reunion caption opposite the snow photo and stages the May prints on the same spread', () => {
  viewport(true);
  const advance = renderPreview({
    album: reunionReviewAlbum,
    firstChapterNumber: 2,
  });
  click(start);
  const heading = screen.getByRole('heading', { name: 'Отново заедно' });
  expect(assets(side('left')!)).toEqual([]);
  expect(assets(side('right')!)).toEqual(['a02-snow']);
  expect(side('left')?.querySelector('article > p')?.textContent).toBe(
    'Беше прекрасно да се видим отново след месец разделени заради ковид',
  );
  advance(7000);
  expect(assets(side('right')!)).toEqual(['a02-forehead']);
  advance(2000);
  expect(assets(side('left')!)).toEqual(['a02-hearts', 'a02-pizza']);
  expect(
    side('right')
      ?.querySelector('[data-asset="a02-forehead"]')
      ?.getAttribute('data-entrance'),
  ).toBe('held');
  expect(screen.getByRole('heading', { name: 'Отново заедно' })).toBe(heading);
  expect(book().dataset.storyTurn).toBeUndefined();
});

it('resets the manually selected photo group on a chapter dash press', () => {
  viewport(false);
  renderPreview({ album: chapterPageReview(completeReviewAlbum) });
  click(browse);
  click('Следваща снимка или група');
  expect(main().querySelector('[data-beat]')?.getAttribute('data-beat')).toBe(
    'c01.birthdays.sisi',
  );
  click('Отначало: Първи спомени');
  expect(main().querySelector('[data-beat]')?.getAttribute('data-beat')).toBe(
    'c01.note',
  );
});
