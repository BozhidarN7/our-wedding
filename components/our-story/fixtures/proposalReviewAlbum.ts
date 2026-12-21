import { composeStoryAlbum } from '../composeStoryAlbum';
import { completeStoryAlbum } from '../storyAlbum';
import { reviewThroughHome } from './homeReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { homeAssets } from '@/components/our-story/homeChapter';
import {
  proposalAssets,
  proposalChapter,
  proposalClose,
  proposalRecapIds,
} from '@/components/our-story/proposalChapter';

const composeStoryAlbumAssets = composeStoryAlbum(reviewThroughHome).assets;
const recapAssets = proposalRecapIds.map((id) => {
  const asset = composeStoryAlbumAssets.find((item) => item.id === id);
  if (!asset) throw new Error(`Missing proposal recap asset: ${id}`);
  return asset;
});

export const proposalReviewAlbum = {
  id: 'our-story-chapter-6-review',
  title: reviewThroughHome.title,
  cover: reviewThroughHome.cover,
  assets: [...recapAssets, ...proposalAssets],
  endpaperTurn: proposalClose,
  chapters: [proposalChapter],
} as const satisfies StoryAlbum;

export const homeToProposalReview = {
  ...proposalReviewAlbum,
  id: 'our-story-chapters-5-6-review',
  assets: [
    ...homeAssets,
    ...proposalReviewAlbum.assets.filter(
      (asset) => !homeAssets.some(({ id }) => id === asset.id),
    ),
  ],
  chapters: [completeStoryAlbum.chapters[4], proposalChapter],
} as const satisfies StoryAlbum;
