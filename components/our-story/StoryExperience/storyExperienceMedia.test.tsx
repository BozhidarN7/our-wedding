import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { composeStoryAlbum } from '../composeStoryAlbum';
import { completeStoryAlbum } from '../storyAlbum';
import { useStoryExperienceSession } from './useStoryExperienceSession';
import type { StoryBeat, StoryPrint } from '@/components/our-story/content';

const pictures = [
  ['note', 'a01-note'],
  ['birthdays.sisi', 'a01-portrait'],
  ['birthdays.sisi-cake', 'a01-cake', 'a01-portrait'],
  ['birthdays.sisi-balloons', 'a03-june-birthday', 'a01-cake'],
  ['birthdays.bozhidar', 'a02-cake', 'a03-june-birthday'],
  ['birthdays.bozhidar-close', 'a02-birthday-close', 'a02-cake'],
  ['birthdays.bozhidar-portrait', 'a02-birthday-portrait', 'a02-cake'],
  ['surprises.basket', 'a03-fruit-basket', 'a02-birthday-portrait'],
  ['surprises.candles', 'a03-candles', 'a03-fruit-basket'],
  ['surprises.plate', 'a03-fruit-plate', 'a03-fruit-basket'],
  ['holidays.christmas', 'a03-small-tree'],
  ['holidays.gifts', 'a01-christmas-gifts', 'a03-small-tree'],
  [
    'holidays.first-new-year',
    'a01-first-new-year',
    'a03-small-tree',
    'a01-christmas-gifts',
  ],
  [
    'holidays.new-year',
    'a03-new-year',
    'a03-small-tree',
    'a01-christmas-gifts',
    'a01-first-new-year',
  ],
];

const baseline = composeStoryAlbum(completeStoryAlbum);
const beats = pictures.map(([id, active, ...held]): StoryBeat => {
  const prints: StoryPrint[] = held.map((assetId) => ({
    assetId,
    role: 'supporting',
  }));
  prints.push(
    id === 'note'
      ? { assetId: active, role: 'artifact' }
      : { assetId: active, role: 'hero', inspect: true },
  );
  return {
    id: `c01.${id}`,
    composition: { layout: id === 'note' ? 'artifact' : 'scrapbook', prints },
    leftPrints: held.length,
    transition: 'cut',
    durationMs: 1000,
    reducedMotion: 'cut',
  };
});
const album = {
  ...baseline,
  chapters: baseline.chapters.map((chapter) =>
    chapter.id === 'c01'
      ? { ...chapter, pages: [{ ...chapter.pages[0], beats }] }
      : chapter,
  ),
};

function setup(reviewAlbum = album, film = false) {
  let now = 0;
  const frames = new Set<() => void>();
  const clock = {
    now: () => now,
    requestFrame(callback: () => void) {
      frames.add(callback);
      return () => frames.delete(callback);
    },
  };
  const images: WarmImage[] = [];
  class WarmImage {
    src = '';
    fetchPriority = 'auto';
    onerror: (() => void) | null = null;
    decode = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          this.rejectDecode = reject;
        }),
    );
    rejectDecode!: (error: Error) => void;
    constructor() {
      images.push(this);
    }
  }
  vi.stubGlobal('Image', WarmImage);
  const resolveLocalImage = (id: string) => ({
    src: id,
    width: 1,
    height: 1,
    filmSrc: film ? 'film/' + id : undefined,
  });
  const hook = renderHook(() =>
    useStoryExperienceSession({ album: reviewAlbum, clock, resolveLocalImage }),
  );
  const { playback, timeline } = hook.result.current;
  const start = () => act(() => playback.start());
  const position = (id: string) =>
    timeline.intervals.find((interval) => interval.id === id)!.startMs;
  return {
    ...hook,
    images,
    playback,
    start,
    requested: () => images.map(({ src }) => src),
    retained: () =>
      images.filter(({ onerror }) => onerror).map(({ src }) => src),
    seek: (id: string) => act(() => playback.seek(position(id))),
    advanceTo(id: string) {
      now = position(id);
      act(() => {
        for (const frame of [...frames]) {
          frames.delete(frame);
          frame();
        }
      });
    },
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('entry warms only the note, June portrait and their next two new images without waiting for decode', () => {
  const media = setup();
  expect(media.requested()).toEqual([]);
  media.start();
  expect(media.requested()).toEqual([
    'a01-note',
    'a01-portrait',
    'a01-cake',
    'a03-june-birthday',
  ]);
  expect(media.images.map(({ fetchPriority }) => fetchPriority)).toEqual([
    'high',
    'high',
    'auto',
    'auto',
  ]);
  expect(
    media.images.every(({ decode }) => decode.mock.calls.length === 1),
  ).toBe(true);
  media.advanceTo('c01.note');
  expect(media.result.current.snapshot.interval?.id).toBe('c01.note');
  expect(media.requested()).toEqual(media.retained());
  media.advanceTo('c01.birthdays.sisi-cake');
  expect(media.retained()).toEqual([
    'a01-portrait',
    'a01-cake',
    'a03-june-birthday',
    'a02-cake',
  ]);
});

test('warms the signature together before the basket and the first two reunion exposures for the cut', () => {
  const media = setup();
  media.start();
  for (const [id] of pictures.slice(0, 7)) media.advanceTo(`c01.${id}`);
  expect(media.retained()).toEqual([
    'a02-cake',
    'a02-birthday-portrait',
    'a03-fruit-basket',
    'a03-candles',
    'a03-fruit-plate',
  ]);
  for (const [id] of pictures.slice(7)) media.advanceTo(`c01.${id}`);
  const turn = media.result.current.timeline.intervals.find(
    ({ kind, chapterId }) => kind === 'page-turn' && chapterId === 'c01',
  )!;
  media.advanceTo(turn.id);
  expect(media.retained()).toEqual([
    'a03-small-tree',
    'a01-christmas-gifts',
    'a01-first-new-year',
    'a03-new-year',
    'a02-snow',
    'a02-hearts',
  ]);
  expect(media.requested()).toEqual([
    ...pictures.map(([, asset]) => asset),
    'a02-snow',
    'a02-hearts',
  ]);
  const april = media.result.current.timeline.intervals.find(
    ({ kind, chapterId }) => kind === 'beat' && chapterId === 'c02',
  )!;
  media.advanceTo(april.id);
  expect(media.retained()).toEqual(['a02-snow', 'a02-hearts', 'a02-pizza']);
});

test('warms each new photograph before its cinematic reveal in the authored album', () => {
  const media = setup(baseline);
  media.start();
  media.advanceTo('c01.birthdays.bozhidar-portrait');
  expect(media.retained()).toEqual(
    expect.arrayContaining([
      'a03-fruit-basket',
      'a03-surprise-gifts',
      'a03-candles',
      'a03-fruit-plate',
    ]),
  );
  media.seek('c01.surprises.gifts');
  expect(media.retained()).toEqual(
    expect.arrayContaining([
      'a03-fruit-basket',
      'a03-surprise-gifts',
      'a03-candles',
    ]),
  );
  media.seek('c04.pompeii');
  expect(media.retained()).toContain('a04-spanish-steps');
  media.seek('c04.rome');
  expect(media.retained()).toEqual(
    expect.arrayContaining(['a04-rome', 'a04-spanish-steps', 'a04-corfu']),
  );
  media.unmount();
});

test('seeks trim the window and exit releases it, even with pending decodes', async () => {
  const media = setup();
  media.start();
  media.seek('c01.surprises.candles');
  expect(media.retained()).toEqual([
    'a03-candles',
    'a03-fruit-basket',
    'a03-fruit-plate',
  ]);
  const original = media.images.find(({ src }) => src === 'a03-candles')!;
  media.seek('c01.note');
  expect(media.retained()).toEqual(['a01-note', 'a01-portrait']);
  media.seek('c01.surprises.basket');
  await act(async () => original.rejectDecode(new Error('Retired decode')));
  expect(media.retained()).toEqual([
    'a03-fruit-basket',
    'a02-birthday-portrait',
    'a03-candles',
    'a03-fruit-plate',
  ]);
  act(() => media.result.current.reset());
  expect(media.retained()).toEqual([]);
  expect(media.result.current.snapshot.interval).toBeNull();
  act(() => media.result.current.playback.start());
  expect(media.retained()).toHaveLength(4);
  media.unmount();
  expect(media.retained()).toEqual([]);
});

test('keeps Chapter 6 proposal and initial recap warming on direct entry', () => {
  const media = setup({ ...album, chapters: album.chapters.slice(-1) });
  media.start();
  expect(media.requested()).toEqual([
    'a06-proposal',
    ...album.chapters
      .at(-1)!
      .pages[0].beats.slice(0, 6)
      .flatMap(
        ({ composition }) =>
          composition.prints?.map(({ assetId }) => assetId) ?? [],
      )
      .filter((id, index, ids) => ids.indexOf(id) === index),
  ]);
});

test('retains the boardwalk, warms four woodland cuts, and narrows the window on a direct valley seek', () => {
  const media = setup();
  media.start();
  media.advanceTo('c02.devin.boardwalk');
  expect(media.retained()).toEqual([
    'a03-devin-boardwalk',
    'a05-graduation',
    'a03-devin-ridge',
    'a03-devin-trail',
    'a03-devin-kiss',
    'a03-devin-tree',
  ]);
  media.advanceTo('c02.devin.trail');
  expect(media.retained()).toEqual([
    'a03-devin-ridge',
    'a03-devin-trail',
    'a03-devin-kiss',
    'a03-devin-tree',
    'a03-devin-lookout',
    'a03-devin-gorge',
  ]);
  media.seek('c02.devin.valley');
  expect(media.retained()).toEqual([
    'a03-devin-valley',
    'a02-devin-platform',
    'a03-musala-hands',
    'a03-beach',
  ]);
  media.seek('c01.note');
  expect(media.retained()).toEqual(['a01-note', 'a01-portrait']);
});

test('warms the Adventures aperture, both Rila plates and the travel edit in a rolling window', () => {
  const media = setup();
  expect(media.requested()).toEqual([]);
  media.start();
  expect(media.requested()).not.toContain('a03-musala-hands');
  media.seek('c02.devin.valley');
  expect(media.retained()).toEqual(
    expect.arrayContaining(['a03-musala-hands', 'a03-beach']),
  );
  media.seek('c03.trail.a03-musala-hands');
  expect(media.retained()).toEqual([
    'a03-musala-hands',
    'a03-beach',
    'a03-sea-fridge',
    'a03-sand-initials',
    'a03-sea-sunrise',
  ]);
  media.seek('c03.peaks.a04-vihren-summit');
  expect(media.retained()).toHaveLength(6);
  expect(media.retained()).toEqual(
    expect.arrayContaining(['a03-rila-facing', 'a03-rila-lakeward']),
  );
  expect(media.requested()).not.toContain('a04-window');
  media.seek('c03.snow.a04-snowman-2024');
  expect(media.retained()).toHaveLength(7);
  expect(media.retained()).toEqual(
    expect.arrayContaining(['a04-window', 'a04-clouds']),
  );
  expect(media.requested().indexOf('a04-window')).toBeLessThan(
    media.requested().indexOf('a04-clouds'),
  );
  media.seek('c04.window');
  expect(media.retained()).toEqual(['a04-window', 'a04-clouds']);
  media.seek('c01.note');
  expect(media.retained()).toEqual(['a01-note', 'a01-portrait']);
  media.unmount();
  expect(media.retained()).toEqual([]);
});

test('retains the current travel print, short overlap and two successors, then only the handoff', () => {
  const media = setup();
  media.start();
  media.seek('c04.pompeii');
  expect(media.retained()).toEqual(
    expect.arrayContaining([
      'a04-vesuvius',
      'a04-pompeii',
      'a04-rome',
      'a04-spanish-steps',
    ]),
  );
  expect(media.retained()).toHaveLength(4);
  media.seek('c04.como');
  expect(media.retained()).toEqual([
    'a04-como',
    'a04-lugano',
    'a04-zagreb',
    'a04-bled',
  ]);
  media.seek('c04.turn');
  expect(media.retained()).toEqual(['a04-alpine-heart', 'a05-bedroom-before']);
  media.unmount();
  expect(media.retained()).toEqual([]);
});

test('holds the doorway through landing, warms comparisons and retains only the two turning prints', () => {
  const media = setup();
  media.start();
  media.seek('c04.turn');
  media.seek('c05.kitchen-before');
  expect(media.retained()).toEqual([
    'a05-bedroom-before',
    'a05-blue-room',
    'a05-kitchen-before',
  ]);
  expect(
    media.requested().filter((id) => id === 'a05-bedroom-before'),
  ).toHaveLength(1);
  media.seek('c05.unfinished-rooms');
  expect(media.retained()).toContain('a05-kitchen-after');
  media.seek('c05.kitchen-comparison');
  expect(media.retained()).toContain('a05-bedroom-ready');
  expect(media.requested()).not.toContain('a06-proposal');
  media.seek('c05.turn');
  expect(media.retained()).toEqual(['a05-bedroom-ready', 'a01-portrait']);
  media.unmount();
  expect(media.retained()).toEqual([]);
});

test('gives apartment photos priority when navigating directly to Chapter 5', () => {
  const media = setup(album, true);
  media.start();
  media.seek('c05.kitchen-before');
  const film = () => media.requested().filter((src) => src.startsWith('film/'));
  expect(media.requested()).toContain('a05-kitchen-before');
  expect(film()).toHaveLength(0);
  media.seek('c05.kitchen-comparison');
  expect(media.requested()).toContain('a05-bedroom-ready');
  expect(film()).toHaveLength(0);
  media.seek('c05.bedroom-comparison');
  expect(film()).toHaveLength(55);
});
