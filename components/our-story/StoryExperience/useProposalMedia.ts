import { useEffect } from 'react';
import { createStoryMediaWindow } from './chapterOneMedia';
import { waitForEntry } from './adventuresMedia';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { compileTimeline } from '@/components/our-story/timeline';
import {
  proposalChapter,
  proposalChapterId,
  proposalMemories,
  proposalPhotoId,
  proposalRecapIds,
} from '@/components/our-story/proposalChapter';
import { proposalRows } from '@/components/our-story/proposalFilm';

type MediaWindow = ReturnType<typeof createStoryMediaWindow>;
type Preload = (src: string, priority?: 'low') => Promise<void>;
const recapLookahead = 12;
const directEntryBuffer = 28;

function updateRecapWindow(
  media: MediaWindow,
  beatId: string,
  reducedMotion: boolean,
) {
  const memory = proposalMemories.get(beatId);
  const ids = new Set<string>();
  const priority = new Set<string>();
  if (!memory) {
    ids.add(proposalPhotoId);
    priority.add(proposalPhotoId);
  } else if (reducedMotion) {
    for (const beat of proposalChapter.pages[0].beats) {
      if ('reducedMotionAnchor' in beat && beat.reducedMotionAnchor) {
        const print = beat.composition.prints?.[0];
        if (print) ids.add(print.assetId);
      }
    }
    ids.add(proposalPhotoId);
    priority.add(memory.assetId);
  } else {
    for (const layer of memory.layers) ids.add(layer.assetId);
    for (const id of proposalRecapIds.slice(
      memory.index,
      memory.index + recapLookahead,
    )) {
      ids.add(id);
    }
    priority.add(memory.assetId);
    const next = proposalRecapIds[memory.index + 1];
    if (next) priority.add(next);
    if (memory.index + recapLookahead >= proposalRecapIds.length) {
      ids.add(proposalPhotoId);
    }
  }
  media.update(ids, priority);
  return ids;
}

function preloadStrips(resolve: StoryImageResolver, preload: Preload) {
  return proposalRows.flatMap((row) =>
    row.photos.flatMap((id) => {
      const source = resolve(id)?.filmSrc;
      return source ? [preload(source, 'low')] : [];
    }),
  );
}

export function prepareProposalEntry(
  beatId: string,
  signal: AbortSignal,
  media: MediaWindow | undefined,
  resolve: StoryImageResolver | undefined,
  preload: Preload,
  reducedMotion: boolean,
) {
  if (!media || !resolve || proposalMemories.get(beatId)?.index !== 0) return;
  const ids = updateRecapWindow(media, beatId, reducedMotion);
  const displayReadiness = [...ids].map((id) => {
    const source = resolve(id);
    return source && media.ready(source.src);
  });
  const warmRecap = reducedMotion
    ? []
    : proposalRecapIds
        .slice(recapLookahead, directEntryBuffer)
        .flatMap((id) => {
          const source = resolve(id);
          return source ? [preload(source.src)] : [];
        });
  const stripReadiness = reducedMotion ? [] : preloadStrips(resolve, preload);
  // An explicit finale jump has no earlier chapters to warm the recap. Buffer
  // an initial display window and warm extra frames without retaining them.
  return waitForEntry(
    signal,
    Promise.all([...displayReadiness, ...warmRecap, ...stripReadiness]),
    30_000,
  );
}

type ProposalMediaOptions = {
  currentChapter?: string;
  currentBeat?: string;
  upcomingPageId?: string | null;
  timeline: ReturnType<typeof compileTimeline>;
  reducedMotion: boolean;
  preparing: boolean;
  media?: MediaWindow;
  preload: Preload;
  resolveLocalImage?: StoryImageResolver;
};

export function useProposalMedia({
  currentChapter,
  currentBeat,
  timeline,
  upcomingPageId,
  reducedMotion,
  preparing,
  media,
  preload,
  resolveLocalImage,
}: ProposalMediaOptions) {
  const warmFilm =
    !reducedMotion &&
    (currentChapter === proposalChapterId ||
      (currentBeat === 'c05.bedroom-comparison' &&
        timeline.pages.some((page) => page.chapterId === proposalChapterId)));
  useEffect(() => {
    if (!warmFilm || !resolveLocalImage) return;
    preloadStrips(resolveLocalImage, preload);
  }, [warmFilm, preload, resolveLocalImage]);

  useEffect(() => {
    if (!media || preparing) return;
    if (currentChapter === proposalChapterId && currentBeat) {
      updateRecapWindow(media, currentBeat, reducedMotion);
    } else media.clear();
  }, [media, preparing, currentChapter, currentBeat, reducedMotion]);

  useEffect(() => () => media?.clear(), [media]);

  const approachingProposal =
    currentChapter === proposalChapterId ||
    (currentChapter !== 'c05' &&
      timeline.pages.some(
        ({ id, chapterId }) =>
          id === upcomingPageId && chapterId === proposalChapterId,
      ));
  useEffect(() => {
    if (!approachingProposal) return;
    const hero = resolveLocalImage?.(proposalPhotoId);
    if (hero) preload(hero.src);
  }, [approachingProposal, preload, resolveLocalImage]);
}
