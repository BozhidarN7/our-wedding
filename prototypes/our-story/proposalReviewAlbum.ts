import { reviewThroughHome } from './homeReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { homeOutgoingTurn } from '@/components/our-story/homeChapter';
import {
  proposalAssets,
  proposalChapter,
} from '@/components/our-story/proposalChapter';

export const proposalReviewAlbum = {
  id: 'our-story-chapter-6-review',
  title: reviewThroughHome.title,
  cover: reviewThroughHome.cover,
  assets: proposalAssets,
  chapters: [proposalChapter],
} as const satisfies StoryAlbum;

const [opening, reunion, adventures, travel, home] = reviewThroughHome.chapters;
const [renovation, together] = home.pages;

export const completeReviewAlbum = {
  ...reviewThroughHome,
  id: 'our-story-chapters-1-6-review',
  assets: [...reviewThroughHome.assets, ...proposalAssets],
  chapters: [
    opening,
    reunion,
    adventures,
    travel,
    {
      ...home,
      pages: [renovation, { ...together, turn: homeOutgoingTurn }],
    },
    proposalChapter,
  ],
} as const satisfies StoryAlbum;
