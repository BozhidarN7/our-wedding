import { useEffect } from 'react';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { compileTimeline } from '@/components/our-story/timeline';
import {
  proposalChapterId,
  proposalPhotoId,
} from '@/components/our-story/proposalChapter';
import { proposalRows } from '@/components/our-story/proposalFilm';

type ProposalMediaOptions = {
  currentChapter?: string;
  currentBeat?: string;
  upcomingPageId?: string | null;
  timeline: ReturnType<typeof compileTimeline>;
  reducedMotion: boolean;
  preload: (src: string) => void;
  resolveLocalImage?: StoryImageResolver;
};

export function useProposalMedia({
  currentChapter,
  currentBeat,
  timeline,
  upcomingPageId,
  reducedMotion,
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
    for (const row of proposalRows) {
      for (const id of row.photos) {
        const src = resolveLocalImage(id)?.filmSrc;
        if (src) preload(src);
      }
    }
  }, [warmFilm, preload, resolveLocalImage]);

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
