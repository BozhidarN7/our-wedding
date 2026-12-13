import { reviewThroughAdventures } from './adventuresReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { adventuresOutgoingTurn } from '@/components/our-story/adventuresChapter';
import {
  travelAssets,
  travelChapter,
} from '@/components/our-story/travelChapter';

export const travelReviewAlbum = {
  id: 'our-story-chapter-4-review',
  title: reviewThroughAdventures.title,
  cover: reviewThroughAdventures.cover,
  assets: travelAssets,
  chapters: [travelChapter],
} as const satisfies StoryAlbum;

const [opening, reunion, adventures] = reviewThroughAdventures.chapters;
const [adventuresPage] = adventures.pages;
const previousAssetIds = new Set(
  reviewThroughAdventures.assets.map(({ id }) => id),
);

export const reviewThroughTravel = {
  ...reviewThroughAdventures,
  id: 'our-story-chapters-1-4-review',
  assets: [
    ...reviewThroughAdventures.assets,
    ...travelAssets.filter(({ id }) => !previousAssetIds.has(id)),
  ],
  chapters: [
    opening,
    reunion,
    {
      ...adventures,
      pages: [{ ...adventuresPage, turn: adventuresOutgoingTurn }],
    },
    travelChapter,
  ],
} as const satisfies StoryAlbum;
