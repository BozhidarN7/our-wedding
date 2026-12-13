import { createStoryMediaWindow } from './chapterOneMedia';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import { reunionFilmShots } from '@/components/our-story/reunionFilm';
import type { StoryTimeline } from '@/components/our-story/timeline';

export function subscribeToReunionMedia(
  playback: StoryPlayback,
  timeline: StoryTimeline,
  resolve: StoryImageResolver,
) {
  const shots = timeline.intervals.flatMap((interval) => {
    const shot = reunionFilmShots.get(interval.id);
    return shot ? [{ interval, ...shot }] : [];
  });
  const first = shots[0];
  const last = shots.at(-1);
  if (!first || !last) return;

  const incomingIndex = timeline.intervals.indexOf(first.interval);
  const approach = timeline.intervals[incomingIndex - 1];
  const previousPicture =
    approach?.kind === 'page-turn'
      ? timeline.intervals[incomingIndex - 2]
      : undefined;
  const outgoingIndex = timeline.intervals.indexOf(last.interval) + 1;
  const approachingSozopol =
    timeline.intervals[outgoingIndex + 1]?.chapterId === 'c03';
  const media = createStoryMediaWindow(resolve);
  let previous: ReturnType<StoryPlayback['getSnapshot']>['interval'];
  function update(discontinuity: boolean) {
    const { interval } = playback.getSnapshot();
    if (interval === previous && !discontinuity) return;
    previous = interval;
    if (!interval) return media.clear();

    if (interval.chapterId !== 'c02') {
      if (interval === approach || interval === previousPicture)
        media.update(
          new Set(shots.slice(0, 2).map(({ primary }) => primary[0])),
          new Set([first.primary[0]]),
        );
      else media.clear();
      return;
    }

    const index =
      interval.kind === 'page-turn'
        ? shots.length - 1
        : shots.findIndex((shot) => shot.interval === interval);
    const shot = shots[index];
    if (!shot) return;
    const ids = new Set<string>([shot.primary[0]]);
    const priority = new Set<string>(ids);
    if (shot.carry) ids.add(shot.carry[0]);
    const boardwalkPassage = shot.startMs >= 37_400 && shot.startMs < 45_700;
    const lookahead = boardwalkPassage && !discontinuity ? 4 : 2;
    for (const incoming of shots.slice(index + 1, index + 1 + lookahead)) {
      ids.add(incoming.primary[0]);
    }
    if (approachingSozopol && index >= shots.length - 3)
      ids.add('a03-sea-fridge');
    media.update(ids, priority);
  }

  update(false);
  const unsubscribe = playback.subscribeFrame(update);
  return () => {
    unsubscribe();
    media.clear();
  };
}
