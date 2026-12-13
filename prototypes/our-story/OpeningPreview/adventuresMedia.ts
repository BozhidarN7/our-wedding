import { createStoryMediaWindow } from './chapterOneMedia';
import {
  adventuresFilmShots,
  adventuresRilaStartMs,
  getAdventuresShotIndex,
  travelWindowBeatId,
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
  const bridge = timeline.intervals.find(({ id }) => id === travelWindowBeatId);
  if (first < 0 && !bridge) return;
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
    const key = shot?.id ?? interval?.id;
    if (!discontinuity && key === previous) return;
    previous = key;
    if (bridge && interval === bridge) {
      media.update(new Set([windowId, parisId]), new Set([windowId]));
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
