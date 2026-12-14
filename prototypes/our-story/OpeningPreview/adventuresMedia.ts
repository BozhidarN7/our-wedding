import { createStoryMediaWindow } from './chapterOneMedia';
import {
  after,
  before,
  blue,
  door,
  ready,
} from '@/components/our-story/homeFilm';
import { travelShots } from '@/components/our-story/travelFilm';
import {
  adventuresFilmShots,
  adventuresRilaStartMs,
  getAdventuresShotIndex,
} from '@/components/our-story/adventuresFilm';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import type { StoryTimeline } from '@/components/our-story/timeline';

export function subscribeToAdventuresMedia(
  playback: StoryPlayback,
  timeline: StoryTimeline,
  startMs: number | undefined,
  resolve: StoryImageResolver,
  media = createStoryMediaWindow(resolve),
) {
  const first = timeline.intervals.findIndex(
    ({ id }) => id === adventuresFilmShots[0].beatId,
  );
  const bridge = timeline.intervals.find(({ id }) => id === travelShots[0].id);

  const home = timeline.intervals.some(({ id }) => id === 'c05.kitchen-before');
  const approach =
    first < 0
      ? []
      : timeline.intervals
          .slice(Math.max(0, first - 3), first)
          .filter(({ chapterId }) => chapterId === 'c02');
  const [windowId, parisId] = ['a04-window', 'a04-paris'];
  if (first < 0 && !bridge && !home) return;
  const proposal = timeline.chapters.some(({ id }) => id === 'c06');
  const homeWindow = new Map([
    ['c05.kitchen-before', [before, door, blue]],
    ['c05.unfinished-rooms', [before, door, blue, after]],
    ['c05.kitchen-comparison', [after, before, door, ready]],
    ['c05.bedroom-comparison', [ready, door]],
    ['c05.turn', [ready]],
  ]);
  let previous: string | undefined;
  function update(discontinuity: boolean) {
    const frame = playback.getFrame();
    const interval = frame?.interval;
    const local =
      frame && startMs !== undefined ? frame.positionMs - startMs : -1;
    const index =
      interval?.chapterId === 'c03' ? getAdventuresShotIndex(local) : -1;
    const shot = adventuresFilmShots[index];
    const travel =
      interval?.chapterId === 'c04'
        ? travelShots.findIndex(({ id }) => id === interval.id)
        : -1;
    const current = travelShots[travel];
    const overlap =
      current?.overlap &&
      frame &&
      frame.positionMs - frame.interval.startMs < current.overlap;
    const key = overlap ? 'edge-' + interval?.id : (shot?.id ?? interval?.id);
    if (!discontinuity && key === previous) return;
    previous = key;
    const prints = interval && homeWindow.get(interval.id);
    if (prints) {
      const ids = new Set(prints.map((print) => print.assetId));
      if (proposal && prints[0] === ready) ids.add('a01-portrait');
      media.update(ids, new Set([prints[0].assetId]));
      return;
    }
    if (current || interval?.id === 'c04.turn') {
      const i = current ? travel : travelShots.length - 1;
      const priority = new Set([travelShots[i].assetId]);
      const ids = new Set(priority);
      if (overlap) ids.add(travelShots[i - 1].assetId);
      for (const next of travelShots.slice(i + 1, i + (travel === 0 ? 2 : 3)))
        ids.add(next.assetId);
      if (home && i >= travelShots.length - 2) ids.add('a05-kitchen-before');
      media.update(ids, priority);
      return;
    }
    if (interval && approach.includes(interval)) {
      media.update(
        new Set(['a03-sea-fridge', 'a03-beach']),
        new Set(['a03-sea-fridge']),
      );
      return;
    }
    if (!shot) return media.clear();

    const priority = new Set([shot.primary[0]]);
    const ids = new Set(priority);
    if (shot.carry) ids.add(shot.carry[0]);
    for (const upcoming of adventuresFilmShots.slice(index + 1, index + 4)) {
      ids.add(upcoming.primary[0]);
    }
    if (local >= 25_500 && local < adventuresRilaStartMs) {
      ids.add('a03-rila-facing');
      ids.add('a03-rila-lakeward');
    }
    if (bridge && local >= 52_200) {
      ids.add(windowId);
      ids.add(parisId);
    }
    const departed = adventuresFilmShots[index - 1];
    if (departed && ids.size < 6) ids.add(departed.primary[0]);
    media.update(ids, priority);
  }
  update(false);
  const unsubscribe = playback.subscribeFrame(update);
  return () => {
    unsubscribe();
    media.clear();
  };
}

export function prepareFilmEntry(
  firstBeat: string,
  media: ReturnType<typeof createStoryMediaWindow> | undefined,
  resolve?: StoryImageResolver,
) {
  if (!media || !resolve) return;
  const ids =
    firstBeat === 'c05.kitchen-before'
      ? [before.assetId]
      : firstBeat === travelShots[0].id
        ? travelShots.slice(0, 2).map((s) => s.assetId)
        : [];
  if (!ids.length) return;
  return (signal: AbortSignal) => {
    const source = resolve(ids[0]);
    if (!source) return Promise.resolve();
    media.update(new Set(ids), new Set([ids[0]]));
    return waitForEntry(signal, media.ready(source.src));
  };
}
function waitForEntry(
  signal: AbortSignal,
  ready: Promise<unknown> | undefined,
) {
  if (!ready) return Promise.resolve();
  return new Promise<void>((resolve) => {
    function finish() {
      clearTimeout(timeout);
      signal.removeEventListener('abort', finish);
      resolve();
    }
    const timeout = setTimeout(finish, 1200);
    signal.addEventListener('abort', finish, { once: true });
    void ready.then(finish, finish);
  });
}
