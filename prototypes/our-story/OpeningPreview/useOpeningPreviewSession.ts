import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  createStoryMediaWindow,
  createStoryPreloader,
  isChapterOneReview,
  subscribeToChapterOneMedia,
} from './chapterOneMedia';
import {
  prepareFilmEntry,
  subscribeToAdventuresMedia,
} from './adventuresMedia';
import { subscribeToReunionMedia } from './reunionMedia';
import { getOpeningPicture } from './openingPicture';
import { prepareProposalEntry, useProposalMedia } from './useProposalMedia';
import { projectTravelFilm } from '@/components/our-story/travelFilm';
import {
  firstAdventure,
  projectAdventuresFilm,
} from '@/components/our-story/adventuresFilm';
import { compileStoryCompositions } from '@/components/our-story/composition';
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
  prepareColdEntries?: boolean;
  resolveScore?: Parameters<typeof createStoryMusic>[2]['resolveSource'];
};

function createSession({
  album,
  clock,
  resolveLocalImage,
  resolveScore,
  prepareColdEntries = false,
}: OpeningPreviewSessionOptions) {
  const film = projectAdventuresFilm(projectTravelFilm(album));
  const timeline = compileTimeline(film);
  const adventuresStartMs = timeline.intervals.find(
    (i) => i.id === firstAdventure.id,
  )?.startMs;
  const scenes = compileStoryCompositions(film, timeline);
  const media = resolveLocalImage && createStoryMediaWindow(resolveLocalImage);
  const proposalMedia =
    prepareColdEntries && resolveLocalImage
      ? createStoryMediaWindow(resolveLocalImage)
      : undefined;
  const preload = createStoryPreloader();
  const firstBeat = timeline.intervals[0];
  const prepareProposal = (id: string, signal: AbortSignal) =>
    prepareProposalEntry(
      id,
      signal,
      proposalMedia,
      resolveLocalImage,
      preload,
      prefersStill(),
    );
  const playback = createStoryPlayback(timeline, {
    clock,
    prepare:
      prepareFilmEntry(
        firstBeat.id,
        media,
        resolveLocalImage,
        prepareColdEntries,
      ) ??
      (firstBeat.chapterId === 'c06' && proposalMedia
        ? (signal) => prepareProposal(firstBeat.id, signal) ?? Promise.resolve()
        : undefined),
    prepareDestination: proposalMedia
      ? (destination, signal) => prepareProposal(destination.id, signal)
      : undefined,
  });
  const music = createStoryMusic(playback, timeline, {
    resolveSource: resolveScore ?? (() => undefined),
  });
  return {
    playback,
    music,
    timeline,
    scenes,
    preload,
    media,
    proposalMedia,
    adventuresStartMs,
  };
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
    {
      playback,
      music,
      timeline,
      scenes,
      preload,
      media,
      proposalMedia,
      adventuresStartMs,
    },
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
    interval?.chapterId === 'c03' ||
    interval?.chapterId === 'c04' ||
    interval?.chapterId === 'c05' ||
    (proposalMedia !== undefined && interval?.chapterId === 'c06');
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
      media,
    );
    return () => {
      opening?.();
      adventures?.();
      reunion?.();
    };
  }, [playback, timeline, scenes, resolveLocalImage, adventuresStartMs, media]);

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

  useProposalMedia({
    currentChapter: interval?.chapterId,
    currentBeat: interval?.id,
    timeline,
    upcomingPageId,
    reducedMotion,
    preparing: snapshot.status === 'preparing',
    media: proposalMedia,
    preload,
    resolveLocalImage,
  });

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
    timeline,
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
