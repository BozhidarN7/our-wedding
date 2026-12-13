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
  book().querySelector<HTMLElement>(`[data-story-side="${name}"]`);
const page = () =>
  side('right')?.querySelector<HTMLElement>('article') ??
  within(book()).getByRole('article');
const assets = (root: ParentNode = book()) =>
  Array.from(root.querySelectorAll('figure[data-asset]'), (figure) =>
    figure.getAttribute('data-asset'),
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
    'clouds',
    'paris',
    'naples',
    'vesuvius',
    'pompeii',
    'rome',
    'barcelona',
    'milan',
    'vihren-ridges',
    'vihren-summit',
    'cherni-vrah',
    'plitvice',
    'bled',
    'corfu',
    'zadar-together',
    'zadar-sunset',
    'sandanski',
    'lugano',
    'zagreb',
    'venice',
    'alpine-heart',
    'como',
    'sea-reflection',
    'sea-heart',
    'august-sunrise',
    'sea-surf',
    'lakes-together',
    'ray-hut',
    'bezbog',
    'polezhan',
    'haramiyata',
    'snowman-2024',
    'snowman-2025',
    'snowman-2026',
  ].map((id) => `a04-${id}`),
  [
    'bedroom-before',
    'blue-room',
    'kitchen-before',
    'kitchen-after',
    'bedroom-ready',
  ].map((id) => `a05-${id}`),
  ['a06-proposal'],
] as const;

const isolatedChapters = [
  [1, openingAlbumFixture, 22_300],
  [2, reunionReviewAlbum, 57_000],
  [3, adventuresReviewAlbum, 59_900],
  [4, travelReviewAlbum, 37_300],
  [5, homeReviewAlbum, 25_800],
  [6, proposalReviewAlbum, 26_000],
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

it('uses the same archive in the combined guest cut without standalone text, date cards or endpaper', () => {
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
      .filter((interval) => interval.kind === 'page-turn')
      .every(({ toPageId }) => toPageId !== null),
  ).toBe(true);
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
      [34_300, 37_300, 'a03-rila-lakeward'],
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
      [0, 4000, 'a04-window'],
      [4000, 5400, 'a04-clouds'],
      [5400, 11_000, 'a04-paris'],
      [11_800, 12_800, 'a04-naples'],
      [33_800, 37_300, 'a04-snowman-2026'],
    ],
    'a04-snowman-2026',
  ],
  [
    5,
    homeReviewAlbum,
    [
      [0, 4500, 'a05-blue-room'],
      [4500, 10_000, 'a05-kitchen-before'],
      [10_000, 18_000, 'a05-kitchen-after'],
      [18_800, 25_800, 'a05-bedroom-ready'],
    ],
    'a05-bedroom-ready',
  ],
  [
    6,
    proposalReviewAlbum,
    [
      [0, 4000, 'a06-proposal'],
      [4000, 12_000, 'a06-proposal'],
      [12_000, 26_000, 'a06-proposal'],
    ],
    'a06-proposal',
  ],
] as const)(
  'plays Chapter %i silently, protecting the authored photo holds through completion',
  (number, album, holds, finalAsset) => {
    viewport(false);
    const createAudio = vi.fn();
    vi.stubGlobal('Audio', createAudio);
    const advance = renderPreview({ album, firstChapterNumber: number });
    click(start);
    const progress =
      number === 2
        ? button('Отначало: Отново заедно')
        : number === 3
          ? button('Отначало: Приключения')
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
      if (number === 4 && photoId === 'a04-snowman-2026')
        expect(
          within(page()).getByText(/връщаме към септември 2023/i),
        ).toBeTruthy();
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
      if (number === 4 && index === 1) advance(4700);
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
    const end = [80_100, 140_800, 178_700, 205_300, 232_100][index];
    expect(getTotalDuration(timeline)).toBe(end);
    expect(timeline.chapters).toEqual([
      { id: 'c01', startMs: 0, endMs: 23_100 },
      { id: 'c02', startMs: 23_100, endMs: index === 0 ? end : 80_900 },
      ...(index > 0
        ? [{ id: 'c03', startMs: 80_900, endMs: index === 1 ? end : 141_400 }]
        : []),
      ...(index > 1
        ? [{ id: 'c04', startMs: 141_400, endMs: index === 2 ? end : 179_500 }]
        : []),
      ...(index > 2
        ? [{ id: 'c05', startMs: 179_500, endMs: index === 3 ? end : 206_100 }]
        : []),
      ...(index > 3 ? [{ id: 'c06', startMs: 206_100, endMs: end }] : []),
    ]);
    expect(
      timeline.audioCues.map(({ cue, positionMs }) => [cue.id, positionMs]),
    ).toEqual([['q01-score-in', 16_000]]);
    expect(timeline.intervals.at(-1)?.kind).toBe('beat');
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
  expect(at(146_800)).toEqual(['a04-paris']);
});

it('keeps populated desktop cinematic sides through all settled beats without exposing future photos', () => {
  viewport(true);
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
    expect(side('left'), interval.id).toBeTruthy();
    expect(side('right'), interval.id).toBeTruthy();
    const right = assets(side('right')!);
    const left = assets(side('left')!);
    if (['c02', 'c03'].includes(interval.chapterId) && !left.length) {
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
      if (interval.chapterId === 'c03') {
        const activeBeat =
          adventuresReviewAlbum.chapters[0].pages[0].beats.find(
            ({ id }) => id === interval.id,
          );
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
    expect(book().textContent?.includes('15 май 2027')).toBe(
      interval.id === 'c06-p01-proposal.anniversary',
    );
  }
  expect(seen).toEqual(new Set(archiveByChapter.flat()));
  advance(232_100 - position);
  expect(main().dataset.storyStatus).toBe('completed');
  expect(assets(side('right')!)).toEqual(['a06-proposal']);
  expect(assets(side('left')!).length).toBeGreaterThan(0);
});

it.each([false, true])(
  'uses one page or one spread per manual turn through odd-length travel (desktop: %s)',
  (desktop) => {
    viewport(desktop);
    const {
      chapters: [
        {
          pages: [paris, journeys, echoes],
        },
      ],
    } = travelReviewAlbum;
    const advance = renderPreview({
      album: travelReviewAlbum,
      firstChapterNumber: 4,
    });
    const settled = () =>
      Array.from(
        main().querySelectorAll<HTMLElement>('article[data-story-page]'),
      );
    const leafIds = () => settled().map(({ dataset }) => dataset.storyPage);
    click(browse);
    expect(leafIds()).toEqual(desktop ? [paris.id, journeys.id] : [paris.id]);
    expect(assets(settled()[0])).toContain('a04-paris');
    expect(assets(main())).not.toContain('a04-snowman-2026');
    expect(button('Назад').disabled).toBe(true);
    const parisGroups = within(settled()[0]).getByRole('navigation', {
      name: /снимки/,
    });
    fireEvent.click(
      within(parisGroups).getByRole('button', {
        name: 'Предишна снимка или група',
      }),
    );
    expect(assets(settled()[0])).toEqual(['a04-clouds']);
    expect(leafIds()).toEqual(desktop ? [paris.id, journeys.id] : [paris.id]);
    fireEvent.click(
      within(parisGroups).getByRole('button', {
        name: 'Следваща снимка или група',
      }),
    );
    expect(assets(settled()[0])).toEqual(['a04-paris']);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    if (!desktop) {
      expect(leafIds()).toEqual([journeys.id]);
      expect(assets(settled()[0])).toContain('a04-como');
      click('Напред');
    }
    advance(60_000);
    expect(leafIds()).toEqual(desktop ? [journeys.id, echoes.id] : [echoes.id]);
    expect(assets(settled().at(-1)!)).toContain('a04-snowman-2026');
    if (desktop) {
      expect(assets(settled()[0])).toContain('a04-como');
      expect(
        settled().map(
          (leaf) =>
            leaf.closest<HTMLElement>('[data-book-side]')?.dataset.bookSide,
        ),
      ).toEqual(['left', 'right']);
    }
    expect(button('Напред').disabled).toBe(true);
    click('Назад');
    expect(leafIds()).toEqual(
      desktop ? [paris.id, journeys.id] : [journeys.id],
    );
  },
);

it('turns from the actual travel chapter into home and back with pause preserved', () => {
  viewport(false);
  const advance = renderPreview({ album: reviewThroughHome });
  click(start);
  advance(178_699);
  expect(page().dataset.beat).toBe('c04-p03-echoes.snowmen');
  expect(within(page()).getByText(/връщаме към септември 2023/i)).toBeTruthy();
  advance(800);
  expect(book().dataset.storyTurn).toBe('c04-p03-echoes.turn');
  expect(assets(page())).toContain('a04-snowman-2026');
  expect(within(page()).queryByText('Вкъщи')).toBeNull();
  advance(1);
  expect(page().dataset.beat).toBe('c05-p01-renovation.rooms');
  expect(within(page()).getByText(/^С теб започнахме/)).toBeTruthy();
  click('Пауза');
  click('Назад');
  expect(page().dataset.beat).toBe('c04-p03-echoes.sunrises');
  expect(main().dataset.storyStatus).toBe('paused');
  click('Напред');
  expect(page().dataset.beat).toBe('c05-p01-renovation.rooms');
  expect(main().dataset.storyStatus).toBe('paused');
});

it('turns from the actual home chapter into the proposal and holds the final date connection', () => {
  viewport(true);
  const advance = renderPreview({ album: completeReviewAlbum });
  click(start);
  advance(198_300);
  expect(assets(page())).toEqual(['a05-bedroom-ready']);
  expect(within(page()).getByText(/^През януари 2024/)).toBeTruthy();
  advance(7000);
  expect(book().dataset.storyTurn).toBe(homeOutgoingTurn.id);
  expect(assets(page())).toContain('a05-bedroom-ready');
  expect(book().textContent).not.toContain('15 май');
  advance(800);
  expect(page().dataset.beat).toBe('c06-p01-proposal.hands');
  expect(page().querySelector('time')).toBeNull();
  advance(4000);
  expect(page().querySelector('time')?.dateTime).toBe('2026-07-26');
  expect(page().textContent).toContain('ти предложих');
  advance(7999);
  expect(book().textContent).not.toContain('15 май');
  advance(1);
  const finalCopy = /15 май 2019.*15 май 2027.*точно осем години/;
  expect(within(page()).getByText(finalCopy)).toBeTruthy();
  advance(14_000);
  expect(main().dataset.storyStatus).toBe('completed');
  advance(60_000);
  expect(within(page()).getByText(finalCopy)).toBeTruthy();
  expect(assets(page())).toEqual(['a06-proposal']);
  click('Отначало');
  expect(book().textContent).not.toContain('15 май');
});

it('shows the dated proposal and final connection in manual Chapter 6 without waiting', () => {
  viewport(false);
  renderPreview({ album: proposalReviewAlbum, firstChapterNumber: 6 });
  click(browse);
  expect(main().querySelector('[data-beat]')?.getAttribute('data-beat')).toBe(
    'c06-p01-proposal.anniversary',
  );
  expect(main().querySelector('time')?.dateTime).toBe('2026-07-26');
  expect(assets(main())).toEqual(['a06-proposal']);
  expect(main().textContent).toContain('15 май 2019');
  expect(main().textContent).toContain('15 май 2027');
  expect(button('Напред').disabled).toBe(true);
});

it('plays four opening sequences on one page and restarts the six chapters from their dashes', async () => {
  viewport(true);
  const album = chapterPageReview(completeReviewAlbum);
  const timeline = compileTimeline(album);
  expect(getTotalDuration(timeline)).toBe(239_800);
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
