import { reviewThroughFirsts } from './firstsReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { firstsOutgoingTurn } from '@/components/our-story/firstsChapter';
import {
  travelAssets,
  travelChapter,
} from '@/components/our-story/travelChapter';

export const travelReviewAlbum = {
  id: 'our-story-chapter-4-review',
  title: reviewThroughFirsts.title,
  cover: reviewThroughFirsts.cover,
  assets: travelAssets,
  chapters: [travelChapter],
} as const satisfies StoryAlbum;

const [opening, reunion, firsts] = reviewThroughFirsts.chapters;
const [devin, rituals, school, seaAndMusala, rila] = firsts.pages;

export const reviewThroughTravel = {
  ...reviewThroughFirsts,
  id: 'our-story-chapters-1-4-review',
  assets: [...reviewThroughFirsts.assets, ...travelAssets],
  chapters: [
    opening,
    reunion,
    {
      ...firsts,
      pages: [
        devin,
        rituals,
        school,
        seaAndMusala,
        { ...rila, turn: firstsOutgoingTurn },
      ],
    },
    travelChapter,
  ],
} as const satisfies StoryAlbum;
