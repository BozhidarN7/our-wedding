import { chapterPageReview } from './chapterPageReview';
import { reviewThroughHome } from './homeReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import {
  homeAssets,
  homeOutgoingTurn,
} from '@/components/our-story/homeChapter';
import {
  proposalAssets,
  proposalChapter,
  proposalClose,
  proposalRecapIds,
} from '@/components/our-story/proposalChapter';

const chapterPageReviewAssets = chapterPageReview(reviewThroughHome).assets;
const recapAssets = proposalRecapIds.map((id) => {
  const asset = chapterPageReviewAssets.find((item) => item.id === id);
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

const [opening, reunion, adventures, travel, home] = reviewThroughHome.chapters;
const [homePage] = home.pages;

export const completeReviewAlbum = {
  ...reviewThroughHome,
  id: 'our-story-chapters-1-6-review',
  assets: [
    ...reviewThroughHome.assets,
    ...recapAssets.filter(
      ({ id }) => !reviewThroughHome.assets.some((asset) => asset.id === id),
    ),
    ...proposalAssets,
  ],
  endpaperTurn: proposalClose,
  chapters: [
    opening,
    reunion,
    adventures,
    travel,
    {
      ...home,
      pages: [{ ...homePage, turn: homeOutgoingTurn }],
    },
    proposalChapter,
  ],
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
  chapters: [completeReviewAlbum.chapters[4], proposalChapter],
} as const satisfies StoryAlbum;
