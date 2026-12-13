import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  isChapterOneReview,
  subscribeToChapterOneMedia,
} from './chapterOneMedia';
import { subscribeToAdventuresMedia } from './adventuresMedia';
import { subscribeToReunionMedia } from './reunionMedia';
import { getOpeningPicture } from './openingPicture';
import {
  projectTravelFilm,
  travelShots,
} from '@/components/our-story/travelFilm';
import { projectAdventuresFilm } from '@/components/our-story/adventuresFilm';
import { compileStoryCompositions } from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import {
  type PlaybackOptions,
  createStoryPlayback,
} from '@/components/our-story/playbackController';
import {
  proposalChapterId,
  proposalPhotoId,
} from '@/components/our-story/proposalChapter';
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
  resolveLocalImage,
  resolveScore,
}: OpeningPreviewSessionOptions) {
  const film = projectTravelFilm(album);
  const { timeline, startMs: adventuresStartMs } = projectAdventuresFilm(
    compileTimeline(film),
  );
  const scenes = compileStoryCompositions(film, timeline);
  function prepareTravel(signal: AbortSignal) {
    const first = resolveLocalImage?.(travelShots[0].assetId);
    if (!first) return Promise.resolve();
    const ready = preload(first.src, true);
    const next = resolveLocalImage?.(travelShots[1].assetId);
    if (next) preload(next.src);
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
  const playback = createStoryPlayback(timeline, {
    clock,
    prepare:
      resolveLocalImage && timeline.intervals[0].id === travelShots[0].id
        ? prepareTravel
        : undefined,
    preserveInspectionPosition: (chapterId) =>
      chapterId === 'c02' || chapterId === 'c04',
  });
  const music = createStoryMusic(playback, timeline, {
    resolveSource: resolveScore ?? (() => undefined),
  });
  const preloaded = new Set<string>();
  function preload(src: string, priority = false) {
    if (preloaded.has(src)) return;
    preloaded.add(src);
    const image = new Image();
    if (priority) image.fetchPriority = 'high';
    image.onerror = () => preloaded.delete(src);
    image.src = src;
    return image.decode?.().catch(() => preloaded.delete(src));
  }
  return { playback, music, timeline, scenes, preload, adventuresStartMs };
}

type MusicStatus = ReturnType<ReturnType<typeof createStoryMusic>['getStatus']>;
const musicMessages: Partial<Record<MusicStatus, string>> = {
  blocked: 'Браузърът блокира звука. Натиснете отново, за да опитате.',
  unavailable: 'Звукът не е наличен. Натиснете отново, за да опитате.',
  interrupted: 'Звукът не е наличен. Натиснете отново, за да опитате.',
};

const motionQuery = '(prefers-reduced-motion: reduce)';
const prefersStill = () => window.matchMedia?.(motionQuery).matches ?? false;

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia?.(motionQuery);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

export function useOpeningPreviewSession(
  options: OpeningPreviewSessionOptions,
) {
  const [
    { playback, music, timeline, scenes, preload, adventuresStartMs },
    setSession,
  ] = useState(() => createSession(options));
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
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    prefersStill,
    () => false,
  );
  const stillScene =
    reducedMotion &&
    !snapshot.showSettledBeat &&
    scene?.prints[0]?.role === 'montage' &&
    scene.reducedMotion === 'still'
      ? [...scenes.values()].findLast(
          (item) =>
            item.interval.pageId === scene.interval.pageId &&
            item.interval.startMs <= scene.interval.startMs &&
            item.reducedMotionAnchor,
        )
      : undefined;
  const upcomingPageId =
    interval?.kind === 'opening'
      ? interval.toPageId
      : interval && getAdjacentPages(timeline, interval.pageId)?.next?.id;

  const nextBeat =
    interval?.kind === 'beat'
      ? timeline.intervals.find(({ startMs }) => startMs === interval.endMs)
      : undefined;
  const nextScene = nextBeat ? scenes.get(nextBeat.id) : undefined;
  const chapterOneReview = isChapterOneReview(interval);
  const opticalMedia =
    interval?.chapterId === 'c03' || interval?.chapterId === 'c04';
  useEffect(() => {
    if (!resolveLocalImage) return;
    const opening = subscribeToChapterOneMedia(
      playback,
      scenes,
      resolveLocalImage,
    );
    const reunion = subscribeToReunionMedia(
      playback,
      timeline,
      resolveLocalImage,
    );
    const adventures = subscribeToAdventuresMedia(
      playback,
      timeline,
      adventuresStartMs,
      resolveLocalImage,
    );
    return () => {
      opening?.();
      adventures?.();
      reunion?.();
    };
  }, [playback, timeline, scenes, resolveLocalImage, adventuresStartMs]);

  useEffect(() => {
    if (
      chapterOneReview ||
      opticalMedia ||
      !nextScene ||
      !resolveLocalImage ||
      nextScene.transition !== 'dissolve'
    )
      return;
    const index = timeline.intervals.indexOf(nextScene.interval);
    const lookahead = nextScene.prints[0]?.role === 'montage' ? 5 : 1;
    for (const step of timeline.intervals.slice(index, index + lookahead)) {
      if (step.kind !== 'beat' || step.pageId !== nextScene.interval.pageId)
        break;
      const upcoming = scenes.get(step.id);
      const print = upcoming?.prints[0];
      if (!print) continue;
      if (
        reducedMotion &&
        print.role === 'montage' &&
        !upcoming?.reducedMotionAnchor
      )
        continue;
      const source = resolveLocalImage(print.asset.id);
      if (source) preload(source.src);
    }
  }, [
    chapterOneReview,
    nextScene,
    opticalMedia,
    preload,
    reducedMotion,
    resolveLocalImage,
    scenes,
    timeline,
  ]);

  useEffect(() => () => playback.exit(), [playback]);

  const approachingProposal =
    interval?.chapterId === proposalChapterId ||
    timeline.pages.some(
      ({ id, chapterId }) =>
        id === upcomingPageId && chapterId === proposalChapterId,
    );
  useEffect(() => {
    if (!approachingProposal) return;
    const hero = resolveLocalImage?.(proposalPhotoId);
    if (hero) preload(hero.src);
  }, [approachingProposal, preload, resolveLocalImage]);

  useEffect(() => {
    if (
      chapterOneReview ||
      interval?.chapterId === 'c02' ||
      opticalMedia ||
      !upcomingPageId ||
      upcomingPageId === 'c02' ||
      upcomingPageId === 'c03' ||
      upcomingPageId === 'c04' ||
      !resolveLocalImage
    )
      return;
    const page = album.chapters
      .flatMap(({ pages }) => pages)
      .find(({ id }) => id === upcomingPageId);
    if (!page) return;
    const recap = page.beats[0].reducedMotionAnchor;
    const beats = recap
      ? page.beats.slice(0, reducedMotion ? 1 : 6)
      : page.beats;
    const ids = new Set(
      beats.flatMap(({ composition }) =>
        (composition.prints ?? []).map(({ assetId }) => assetId),
      ),
    );
    for (const id of ids) {
      const source = resolveLocalImage(id);
      if (source) preload(source.src);
    }
  }, [
    album,
    chapterOneReview,
    interval?.chapterId,
    opticalMedia,
    preload,
    reducedMotion,
    upcomingPageId,
    resolveLocalImage,
  ]);

  const picture = getOpeningPicture({
    album,
    playback,
    snapshot,
    scene,
    stillScene,
    scenes,
    reducedMotion,
    adventuresStartMs,
    resolveLocalImage,
  });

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
    musicMessage: musicMessages[musicStatus],
    timeline,
    snapshot,
    reset,
    restartChapter,
    ...picture,
  };
}
