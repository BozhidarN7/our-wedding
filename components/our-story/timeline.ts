import type { StoryAlbum, StoryAudioCue } from './content';
import { validateContent } from './validateContent';

type TimeRange = { readonly startMs: number; readonly endMs: number };
type ChapterRange = TimeRange & { readonly id: string };
type PageRange = ChapterRange & { readonly chapterId: string };

type TimelineInterval = TimeRange & {
  readonly id: string;
  readonly chapterId: string;
} & (
    | {
        readonly kind: 'opening';
        readonly toPageId: string;
        readonly reducedMotion: 'hold-and-cut' | 'fade';
      }
    | {
        readonly kind: 'beat';
        readonly pageId: string;
      }
    | {
        readonly kind: 'page-turn';
        readonly pageId: string;
        readonly toPageId: string | null;
        readonly reducedMotion: 'hold-and-cut' | 'fade';
      }
  );

type PhotoPosition = {
  readonly assetId: string;
  readonly chapterId: string;
  readonly pageId: string;
  readonly beatId: string;
  readonly positionMs: number;
};

export type StoryTimeline = {
  readonly intervals: readonly TimelineInterval[];
  readonly chapters: readonly ChapterRange[];
  readonly pages: readonly PageRange[];
  readonly photoPositions: readonly PhotoPosition[];
  readonly audioCues: readonly {
    readonly cue: StoryAudioCue;
    readonly positionMs: number;
  }[];
};

export function compileTimeline(album: StoryAlbum): StoryTimeline {
  const issues = validateContent(album);
  if (issues.length) {
    throw new Error(
      `Invalid Our Story content:\n${issues.map(({ path, message }) => `${path}: ${message}`).join('\n')}`,
    );
  }

  const intervals: TimelineInterval[] = [];
  const chapters: ChapterRange[] = [];
  const pages: PageRange[] = [];
  const photoPositions: PhotoPosition[] = [];
  const audioCues: StoryTimeline['audioCues'][number][] = [];
  const pageIds = album.chapters.flatMap((chapter) =>
    chapter.pages.map(({ id }) => id),
  );
  let positionMs = 0;

  function takeTime(durationMs: number): TimeRange {
    const startMs = positionMs;
    positionMs += durationMs;
    return { startMs, endMs: positionMs };
  }

  if (album.opening) {
    intervals.push({
      kind: 'opening',
      id: album.opening.id,
      chapterId: album.chapters[0].id,
      toPageId: pageIds[0],
      reducedMotion: album.opening.reducedMotion,
      ...takeTime(album.opening.durationMs),
    });
  }

  for (const chapter of album.chapters) {
    // Opening counts toward Chapter 1; outgoing turns belong to their source page.
    const chapterStartMs = chapters.length ? positionMs : 0;
    for (const page of chapter.pages) {
      const pageStartMs = positionMs;
      for (const beat of page.beats) {
        const { startMs, endMs } = takeTime(beat.durationMs);
        intervals.push({
          kind: 'beat',
          id: beat.id,
          chapterId: chapter.id,
          pageId: page.id,
          startMs,
          endMs,
        });

        for (const print of beat.composition.prints ?? []) {
          if (!print.inspect) continue;
          photoPositions.push({
            assetId: print.assetId,
            chapterId: chapter.id,
            pageId: page.id,
            beatId: beat.id,
            positionMs: startMs,
          });
        }
        for (const cue of beat.audioCues ?? []) {
          audioCues.push({ cue, positionMs: startMs + cue.offsetMs });
        }
      }

      const toPageId = pageIds[pages.length + 1] ?? null;
      const turn = toPageId ? page.turn : album.endpaperTurn;
      if (turn) {
        intervals.push({
          kind: 'page-turn',
          id: turn.id,
          chapterId: chapter.id,
          pageId: page.id,
          toPageId,
          reducedMotion: turn.reducedMotion,
          ...takeTime(turn.durationMs),
        });
      }
      pages.push({
        id: page.id,
        chapterId: chapter.id,
        startMs: pageStartMs,
        endMs: positionMs,
      });
    }
    chapters.push({
      id: chapter.id,
      startMs: chapterStartMs,
      endMs: positionMs,
    });
  }

  audioCues.sort((a, b) => a.positionMs - b.positionMs);
  return { intervals, chapters, pages, photoPositions, audioCues };
}

export function getTotalDuration(timeline: StoryTimeline): number {
  return timeline.intervals.at(-1)?.endMs ?? 0;
}

// Intervals are [start, end), except completion retains the final interval at its end.
// Opening has no active logical page, and a turn belongs to its outgoing page.
export function resolvePosition(timeline: StoryTimeline, positionMs: number) {
  const position = Math.min(
    getTotalDuration(timeline),
    Math.max(0, Number.isNaN(positionMs) ? 0 : positionMs),
  );
  const interval = timeline.intervals.findLast(
    ({ startMs }) => startMs <= position,
  );
  return (
    interval && {
      interval,
      positionMs: position,
      elapsedMs: position - interval.startMs,
    }
  );
}

export function getAdjacentPages(timeline: StoryTimeline, pageId: string) {
  const index = timeline.pages.findIndex(({ id }) => id === pageId);
  if (index === -1) return undefined;
  return {
    previous: timeline.pages[index - 1],
    next: timeline.pages[index + 1],
  };
}

export function getPhotoPositions(
  timeline: StoryTimeline,
  pageId: string,
): readonly PhotoPosition[] {
  return timeline.photoPositions.filter((photo) => photo.pageId === pageId);
}

function rangeProgress(range: TimeRange | undefined, positionMs: number) {
  if (!range) return undefined;
  const position = Number.isNaN(positionMs) ? 0 : positionMs;
  return Math.min(
    1,
    Math.max(0, (position - range.startMs) / (range.endMs - range.startMs)),
  );
}

export function getChapterProgress(
  timeline: StoryTimeline,
  chapterId: string,
  positionMs: number,
) {
  return rangeProgress(
    timeline.chapters.find(({ id }) => id === chapterId),
    positionMs,
  );
}

export function getPageProgress(
  timeline: StoryTimeline,
  pageId: string,
  positionMs: number,
) {
  return rangeProgress(
    timeline.pages.find(({ id }) => id === pageId),
    positionMs,
  );
}
