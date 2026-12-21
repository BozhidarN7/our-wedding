import type { StoryCompositionScene } from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import type { StoryTimeline } from '@/components/our-story/timeline';

type PreviewInterval = StoryTimeline['intervals'][number];

export function isChapterOneReview(interval: PreviewInterval | null) {
  return (
    interval?.chapterId === 'c01' &&
    (interval.kind === 'opening' ? interval.toPageId : interval.pageId) ===
      'c01'
  );
}

export function subscribeToChapterOneMedia(
  playback: StoryPlayback,
  scenes: ReadonlyMap<string, StoryCompositionScene>,
  resolve: StoryImageResolver,
) {
  const shots = [...scenes.values()].filter(({ interval }) =>
    isChapterOneReview(interval),
  );
  if (!shots.length) return;

  const seen = new Set<string>();
  const introductions = shots.map(({ prints }) =>
    prints.flatMap(({ assetId }) => {
      if (seen.has(assetId)) return [];
      seen.add(assetId);
      return [assetId];
    }),
  );
  const retained = createStoryMediaWindow(resolve);
  let previous: PreviewInterval | null = null;
  let previousStatus = playback.getSnapshot().status;

  function update(discontinuity: boolean) {
    const { interval, status } = playback.getSnapshot();
    // Resume republishes the same interval as a discontinuity, like an explicit seek.
    const resumed =
      interval === previous &&
      status === 'playing' &&
      (previousStatus === 'paused' || previousStatus === 'inspecting');
    previousStatus = status;
    if (!discontinuity && interval === previous) return;
    const seek = discontinuity && !resumed;
    const entering = previous === null;
    previous = interval;
    const ids = new Set<string>();
    const priority = new Set<string>();

    if (interval && isChapterOneReview(interval)) {
      const opening = interval.kind === 'opening';
      const index = opening
        ? 0
        : interval.kind === 'page-turn'
          ? shots.length - 1
          : shots.findIndex(({ interval: shot }) => shot === interval);
      const shot = shots[index];
      const add = ({ assetId }: { assetId: string }) => ids.add(assetId);
      for (const id of introductions[index]) {
        ids.add(id);
        priority.add(id);
      }
      shot.prints.forEach(add);
      if (shot.outgoing) add(shot.outgoing);
      if (shot.leftPrints === undefined)
        shots
          .slice(0, index)
          .findLast(({ prints }) => prints.length)
          ?.prints.forEach(add);

      // Cover entry and the normal note hold share the same four-image window.
      const lookahead =
        opening || (index === 0 && (entering || !seek)) ? 3 : seek ? 1 : 2;
      const upcoming = introductions
        .slice(index + 1)
        .flat()
        .slice(0, lookahead);
      upcoming.forEach((id) => ids.add(id));
      if (index === 0 && upcoming[0]) priority.add(upcoming[0]);

      const basket = 'c01.surprises.basket';
      if (
        shot.interval.id === basket ||
        (!seek && shots[index + 1]?.interval.id === basket)
      ) {
        for (const id of ['a03-candles', 'a03-fruit-plate']) {
          if (seen.has(id)) ids.add(id);
        }
      }
    }

    retained.update(ids, priority);
  }

  const unsubscribe = playback.subscribeFrame(update);
  update(false);
  return () => {
    unsubscribe();
    retained.clear();
  };
}

export function createStoryMediaWindow(resolve: StoryImageResolver) {
  const retained = new Map<string, HTMLImageElement>();
  const readiness = new WeakMap<HTMLImageElement, Promise<boolean>>();
  function update(ids: ReadonlySet<string>, priority: ReadonlySet<string>) {
    const sources = new Map<string, boolean>();
    for (const id of ids) {
      const source = resolve(id);
      if (source)
        sources.set(source.src, sources.get(source.src) || priority.has(id));
    }
    for (const [src, image] of retained) {
      if (sources.has(src)) continue;
      image.onerror = null;
      retained.delete(src);
    }
    for (const [src, highPriority] of sources) {
      if (retained.has(src)) continue;
      const image = new Image();
      const forget = () => {
        const current = retained.get(src);
        if (current?.onerror !== forget) return;
        current.onerror = null;
        retained.delete(src);
      };
      retained.set(src, image);
      image.onerror = forget;
      if (highPriority) image.fetchPriority = 'high';
      image.src = src;
      if (image.decode)
        readiness.set(
          image,
          image.decode().then(
            () => true,
            () => {
              forget();
              return false;
            },
          ),
        );
    }
  }
  return {
    update,
    ready(src: string) {
      const image = retained.get(src);
      return image && readiness.get(image);
    },
    clear: () => update(new Set(), new Set()),
  };
}

export function createStoryPreloader() {
  const preloaded = new Map<string, Promise<void>>();
  return (src: string, priority?: 'low') => {
    const existing = preloaded.get(src);
    if (existing) return existing;
    const image = new Image();
    image.onerror = () => preloaded.delete(src);
    if (priority) image.fetchPriority = priority;
    image.src = src;
    const ready =
      image.decode?.().catch(() => {
        preloaded.delete(src);
      }) ?? Promise.resolve();
    preloaded.set(src, ready);
    return ready;
  };
}
