// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { StoryAlbum, StoryAudioCue } from './content';
import {
  chapterOneFixture,
  groupedPhotosFixture,
  montageFixture,
} from './storyFixtures';
import {
  compileTimeline,
  getAdjacentPages,
  getChapterProgress,
  getPageProgress,
  getPhotoPositions,
  getTotalDuration,
  resolvePosition,
} from './timeline';

const chapterOne = compileTimeline(chapterOneFixture);
const openingSchedule = [
  ['c01-cover.open', 'opening', 0, 1400],
  ['c01-p01-note.land', 'beat', 1400, 3000],
  ['c01-p01-note.read', 'beat', 3000, 10000],
  ['c01-p01-note.turn', 'page-turn', 10000, 11000],
  ['c01-p02-context.read', 'beat', 11000, 18000],
  ['c01-p02-context.turn', 'page-turn', 18000, 18800],
  ['c01-p03-text.read', 'beat', 18800, 25500],
  ['c01-p03-text.turn', 'page-turn', 25500, 26500],
  ['c01-p04-birthday.portrait', 'beat', 26500, 31500],
  ['c01-p04-birthday.cake', 'beat', 31500, 37800],
  ['c01-p04-birthday.pair', 'beat', 37800, 40800],
  ['c01-p04-birthday.turn', 'page-turn', 40800, 41600],
  ['synthetic-destination.hold', 'beat', 41600, 42600],
] as const;

describe('compiling Our Story', () => {
  it('preserves the approved 41.6-second opening without timing the idle cover or counting reveals twice', () => {
    expect(
      chapterOne.intervals.map(({ id, kind, startMs, endMs }) => [
        id,
        kind,
        startMs,
        endMs,
      ]),
    ).toEqual(openingSchedule);
    expect(chapterOne.chapters).toEqual([
      { id: 'c01', startMs: 0, endMs: 41600 },
      { id: 'synthetic-after-chapter-1', startMs: 41600, endMs: 42600 },
    ]);
    expect(
      chapterOne.pages.map(({ id, startMs, endMs }) => [id, startMs, endMs]),
    ).toEqual([
      ['c01-p01-note', 1400, 11000],
      ['c01-p02-context', 11000, 18800],
      ['c01-p03-text', 18800, 26500],
      ['c01-p04-birthday', 26500, 41600],
      ['synthetic-destination', 41600, 42600],
    ]);
    expect(getTotalDuration(chapterOne)).toBe(42600);
  });

  it('has one optional score cue, at the cake reveal, without assuming a cleared track or offset', () => {
    expect(chapterOne.audioCues).toEqual([
      {
        positionMs: 31500,
        cue: {
          id: 'q01-score-in',
          assetId: 'a01-score',
          offsetMs: 0,
          action: 'start',
        },
      },
    ]);
  });

  it('compiles beat-local cues to ordered positions without changing the content or visual duration', () => {
    const audioCues = [
      {
        id: 'fade',
        assetId: 'score',
        offsetMs: 800,
        action: 'fade-out',
        durationMs: 400,
      },
      {
        id: 'start',
        assetId: 'score',
        offsetMs: 50,
        action: 'start',
        trackOffsetMs: 200,
      },
    ] as const satisfies readonly StoryAudioCue[];
    const chapter = montageFixture.chapters[0];
    const page = chapter.pages[0];
    const album: StoryAlbum = {
      ...montageFixture,
      assets: [
        ...montageFixture.assets,
        { id: 'score', kind: 'audio', approval: 'approved' },
      ],
      chapters: [
        {
          ...chapter,
          pages: [
            {
              ...page,
              beats: page.beats.map((beat, index) =>
                index === 1 ? { ...beat, audioCues } : beat,
              ),
            },
          ],
        },
      ],
    };
    const original = structuredClone(album);
    const timeline = compileTimeline(album);

    expect(timeline.audioCues).toEqual([
      { positionMs: 1050, cue: audioCues[1] },
      { positionMs: 1800, cue: audioCues[0] },
    ]);
    expect(timeline.intervals).toEqual(
      compileTimeline(montageFixture).intervals,
    );
    expect(compileTimeline(album)).toEqual(timeline);
    expect(album).toEqual(original);
  });
});

describe('resolving positions', () => {
  it.each(openingSchedule)(
    'resolves %s at its start and just before its end',
    (id, kind, start, end) => {
      expect(resolvePosition(chapterOne, start)).toMatchObject({
        positionMs: start,
        elapsedMs: 0,
        interval: { id, kind },
      });
      expect(resolvePosition(chapterOne, end - 0.25)).toMatchObject({
        positionMs: end - 0.25,
        elapsedMs: end - start - 0.25,
        interval: { id, kind },
      });
    },
  );

  it('points opening and turns at the incoming page without activating it early', () => {
    expect(resolvePosition(chapterOne, 900)?.interval).toMatchObject({
      kind: 'opening',
      chapterId: 'c01',
      toPageId: 'c01-p01-note',
      reducedMotion: 'hold-and-cut',
    });
    expect(resolvePosition(chapterOne, 900)?.interval).not.toHaveProperty(
      'pageId',
    );
    expect(resolvePosition(chapterOne, 41200)?.interval).toMatchObject({
      kind: 'page-turn',
      chapterId: 'c01',
      pageId: 'c01-p04-birthday',
      toPageId: 'synthetic-destination',
    });
    expect(resolvePosition(chapterOne, 41600)?.interval).toMatchObject({
      kind: 'beat',
      chapterId: 'synthetic-after-chapter-1',
      pageId: 'synthetic-destination',
    });
  });

  it.each([-10, -Infinity, NaN])('clamps %s to the opening', (position) => {
    expect(resolvePosition(chapterOne, position)).toEqual(
      resolvePosition(chapterOne, 0),
    );
  });

  it.each([42600, 42601, Infinity])(
    'holds the final beat at completion (%s)',
    (position) => {
      expect(resolvePosition(chapterOne, position)).toMatchObject({
        positionMs: 42600,
        elapsedMs: 1000,
        interval: { kind: 'beat', id: 'synthetic-destination.hold' },
      });
    },
  );
});

describe('page navigation and progress', () => {
  it('walks adjacent authored pages, crossing chapters without wrapping or including the cover', () => {
    expect(getAdjacentPages(chapterOne, 'c01-p01-note')).toEqual({
      previous: undefined,
      next: chapterOne.pages[1],
    });
    expect(getAdjacentPages(chapterOne, 'c01-p04-birthday')).toEqual({
      previous: chapterOne.pages[2],
      next: chapterOne.pages[4],
    });
    expect(getAdjacentPages(chapterOne, 'synthetic-destination')).toEqual({
      previous: chapterOne.pages[3],
      next: undefined,
    });
    expect(getAdjacentPages(chapterOne, 'c01-cover')).toBeUndefined();
  });

  it('counts the opening toward the initial chapter and the outgoing turn toward the source chapter', () => {
    expect(getChapterProgress(chapterOne, 'c01', 700)).toBeCloseTo(700 / 41600);
    expect(getChapterProgress(chapterOne, 'c01', 41200)).toBeCloseTo(
      41200 / 41600,
    );
    expect(getChapterProgress(chapterOne, 'c01', 41600)).toBe(1);
    expect(
      getChapterProgress(chapterOne, 'synthetic-after-chapter-1', 41599),
    ).toBe(0);
    expect(
      getChapterProgress(chapterOne, 'synthetic-after-chapter-1', 41600),
    ).toBe(0);
    expect(
      getChapterProgress(chapterOne, 'synthetic-after-chapter-1', 42100),
    ).toBe(0.5);
    expect(
      getChapterProgress(chapterOne, 'synthetic-after-chapter-1', 50000),
    ).toBe(1);
    expect(getChapterProgress(chapterOne, 'unknown', 0)).toBeUndefined();
  });

  it('starts page progress after opening and continues through the outgoing turn', () => {
    expect(getPageProgress(chapterOne, 'c01-p01-note', 1399)).toBe(0);
    expect(getPageProgress(chapterOne, 'c01-p01-note', 1400)).toBe(0);
    expect(getPageProgress(chapterOne, 'c01-p01-note', 6200)).toBe(0.5);
    expect(getPageProgress(chapterOne, 'c01-p01-note', 10500)).toBeCloseTo(
      9100 / 9600,
    );
    expect(getPageProgress(chapterOne, 'c01-p01-note', 11000)).toBe(1);
    expect(getPageProgress(chapterOne, 'c01-p02-context', 11000)).toBe(0);
    expect(getPageProgress(chapterOne, 'c01-p02-context', NaN)).toBe(0);
    expect(getPageProgress(chapterOne, 'c01-p02-context', Infinity)).toBe(1);
    expect(getPageProgress(chapterOne, 'unknown', 0)).toBeUndefined();
  });
});

describe('photograph inspection positions', () => {
  it('recovers both birthday reveals without creating additional entries for the paired hold or the note', () => {
    expect(getPhotoPositions(chapterOne, 'c01-p04-birthday')).toMatchObject([
      {
        assetId: 'a01-portrait',
        beatId: 'c01-p04-birthday.portrait',
        positionMs: 26500,
      },
      {
        assetId: 'a01-cake',
        beatId: 'c01-p04-birthday.cake',
        positionMs: 31500,
      },
    ]);
    expect(getPhotoPositions(chapterOne, 'c01-p01-note')).toEqual([]);
    expect(getPhotoPositions(chapterOne, 'c01-p02-context')).toEqual([]);
  });

  it('maps montage frames to distinct authored positions that seek back to the correct beats', () => {
    const timeline = compileTimeline(montageFixture);
    const photos = getPhotoPositions(timeline, 'montage-page');
    expect(
      photos.map(({ assetId, positionMs }) => [assetId, positionMs]),
    ).toEqual([
      ['frame-a', 0],
      ['frame-b', 1000],
      ['frame-c', 2200],
    ]);
    for (const photo of photos) {
      expect(
        resolvePosition(timeline, photo.positionMs)?.interval,
      ).toMatchObject({
        kind: 'beat',
        id: photo.beatId,
        pageId: photo.pageId,
      });
    }
    expect(getTotalDuration(timeline)).toBe(3500);
    expect(getAdjacentPages(timeline, 'montage-page')).toEqual({
      previous: undefined,
      next: undefined,
    });
  });

  it('keeps simultaneous photos individually inspectable at one timestamp and permits a later reuse', () => {
    const timeline = compileTimeline(groupedPhotosFixture);
    expect(getPhotoPositions(timeline, 'grouped-page')).toMatchObject([
      { assetId: 'group-a', beatId: 'grouped-page.reveal', positionMs: 0 },
      { assetId: 'group-b', beatId: 'grouped-page.reveal', positionMs: 0 },
      { assetId: 'group-c', beatId: 'grouped-page.reveal', positionMs: 0 },
    ]);
    expect(resolvePosition(timeline, 2800)?.interval.id).toBe(
      'grouped-page.hold',
    );
    expect(getPhotoPositions(timeline, 'grouped-encore')).toMatchObject([
      { assetId: 'group-a', beatId: 'grouped-encore.reveal', positionMs: 3800 },
    ]);
    expect(resolvePosition(timeline, 3800)?.interval.id).toBe(
      'grouped-encore.reveal',
    );
    expect(getPhotoPositions(timeline, 'unknown')).toEqual([]);
    expect(getTotalDuration(timeline)).toBe(5800);
  });
});
