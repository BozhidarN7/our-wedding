import {
  createStoryMediaWindow,
  createStoryPreloader,
} from './chapterOneMedia';
import { prepareFilmEntry } from './adventuresMedia';
import { prepareProposalEntry } from './useProposalMedia';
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
import { compileTimeline } from '@/components/our-story/timeline';

export const motionQuery = '(prefers-reduced-motion: reduce)';
export const prefersStill = () =>
  window.matchMedia?.(motionQuery).matches ?? false;

export type StoryExperienceSessionOptions = Pick<PlaybackOptions, 'clock'> & {
  album: StoryAlbum & { cover: NonNullable<StoryAlbum['cover']> };
  resolveLocalImage?: StoryImageResolver;
  prepareColdEntries?: boolean;
  initialChapterId?: string;
  resolveScore?: Parameters<typeof createStoryMusic>[2]['resolveSource'];
};

export function createSession({
  album,
  clock,
  resolveLocalImage,
  resolveScore,
  prepareColdEntries = false,
  initialChapterId,
}: StoryExperienceSessionOptions) {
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
  const initialPositionMs =
    timeline.pages.find((page) => page.chapterId === initialChapterId)
      ?.startMs ?? 0;
  const firstBeat =
    timeline.intervals.find(
      (interval) => interval.startMs === initialPositionMs,
    ) ?? timeline.intervals[0];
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
    initialPositionMs,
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
