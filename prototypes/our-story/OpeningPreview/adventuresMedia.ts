import { createStoryMediaWindow } from './chapterOneMedia';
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
) {
  const first = timeline.intervals.findIndex(
    ({ id }) => id === adventuresFilmShots[0].beatId,
  );
  const bridge = timeline.intervals.find(({ id }) => id === travelShots[0].id);
  if (first < 0 && !bridge) return;
  const home = timeline.intervals.some(({ id }) => id === 'c05.kitchen-before');
  const approach =
    first < 0
      ? []
      : timeline.intervals
          .slice(Math.max(0, first - 3), first)
          .filter(({ chapterId }) => chapterId === 'c02');
  const [windowId, parisId] = ['a04-window', 'a04-paris'];
  const media = createStoryMediaWindow(resolve);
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
