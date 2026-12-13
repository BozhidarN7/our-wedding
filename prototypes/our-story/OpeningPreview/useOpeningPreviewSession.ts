import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  type StoryCompositionScene,
  compileStoryCompositions,
} from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import {
  type PlaybackOptions,
  createStoryPlayback,
} from '@/components/our-story/playbackController';
import { createStoryMusic } from '@/components/our-story/storyMusic';
import {
  compileTimeline,
  getAdjacentPages,
} from '@/components/our-story/timeline';

export type OpeningPreviewSessionOptions = Pick<PlaybackOptions, 'clock'> & {
  album: StoryAlbum & { cover: NonNullable<StoryAlbum['cover']> };
  resolveLocalImage?: StoryImageResolver;
  resolveScore?: Parameters<typeof createStoryMusic>[2]['resolveSource'];
};

function createSession({
  album,
  clock,
  resolveScore,
}: OpeningPreviewSessionOptions) {
  const timeline = compileTimeline(album);
  const scenes = compileStoryCompositions(album, timeline);
  const playback = createStoryPlayback(timeline, { clock });
  const music = createStoryMusic(playback, timeline, {
    resolveSource: resolveScore ?? (() => undefined),
  });
  return { playback, music, timeline, scenes };
}

function preloadImage(src: string) {
  const image = new Image();
  image.src = src;
  void image.decode?.().catch(() => {});
}

export function useOpeningPreviewSession(
  options: OpeningPreviewSessionOptions,
) {
  const [{ playback, music, timeline, scenes }, setSession] = useState(() =>
    createSession(options),
  );
  const snapshot = useSyncExternalStore(
    playback.subscribe,
    playback.getSnapshot,
  );
  const musicStatus = useSyncExternalStore(music.subscribe, music.getStatus);
  const { interval } = snapshot;
  const outgoing =
    interval?.kind === 'page-turn'
      ? timeline.intervals.findLast(
          (item) => item.kind === 'beat' && item.endMs === interval.startMs,
        )
      : undefined;
  const sceneId = interval?.kind === 'beat' ? interval.id : outgoing?.id;
  const scene = sceneId ? scenes.get(sceneId) : undefined;
  const { album, resolveLocalImage } = options;
  const upcomingPageId =
    interval?.kind === 'opening'
      ? interval.toPageId
      : interval && getAdjacentPages(timeline, interval.pageId)?.next?.id;

  const nextBeat =
    interval?.kind === 'beat'
      ? timeline.intervals.find(({ startMs }) => startMs === interval.endMs)
      : undefined;
  const nextScene = nextBeat ? scenes.get(nextBeat.id) : undefined;
  const nextDissolveSrc =
    nextScene?.transition === 'dissolve' &&
    resolveLocalImage?.(nextScene.prints[0].asset.id)?.src;

  useEffect(() => {
    if (nextDissolveSrc) preloadImage(nextDissolveSrc);
  }, [nextDissolveSrc]);

  useEffect(() => () => playback.exit(), [playback]);

  useEffect(() => {
    if (!upcomingPageId || !resolveLocalImage) return;
    const page = album.chapters
      .flatMap(({ pages }) => pages)
      .find(({ id }) => id === upcomingPageId);
    const ids = new Set(
      page?.beats.flatMap(({ composition }) =>
        (composition.prints ?? []).map(({ assetId }) => assetId),
      ),
    );
    for (const id of ids) {
      const source = resolveLocalImage(id);
      if (source) preloadImage(source.src);
    }
  }, [album, upcomingPageId, resolveLocalImage]);

  function reset() {
    playback.exit();
    setSession(createSession(options));
  }

  function restartChapter(chapterId: string) {
    const firstPage = timeline.pages.find(
      (page) => page.chapterId === chapterId,
    );
    if (firstPage) playback.seek(firstPage.startMs, true);
  }

  return {
    playback,
    music,
    musicStatus,
    timeline,
    scenes,
    scene,
    snapshot,
    reset,
    restartChapter,
  };
}

export function getFacingScene(
  scenes: ReadonlyMap<string, StoryCompositionScene>,
  scene: StoryCompositionScene | undefined,
  chapterPages: boolean,
) {
  if (!scene || scene.desktopSpread === 'note-detail') return scene;
  const { chapterId, pageId, startMs } = scene.interval;
  return (
    [...scenes.values()].findLast(
      ({ interval, prints }) =>
        prints.length > 0 &&
        interval.endMs <= startMs &&
        (chapterPages
          ? interval.chapterId === chapterId
          : interval.pageId !== pageId || scene.desktopSpread === 'photo-pair'),
    ) ?? scene
  );
}
