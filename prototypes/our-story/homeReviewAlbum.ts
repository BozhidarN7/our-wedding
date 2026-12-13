import { reviewThroughTravel } from './travelReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { homeAssets, homeChapter } from '@/components/our-story/homeChapter';
import { travelOutgoingTurn } from '@/components/our-story/travelChapter';

export const homeReviewAlbum = {
  id: 'our-story-chapter-5-review',
  title: reviewThroughTravel.title,
  cover: reviewThroughTravel.cover,
  assets: homeAssets,
  chapters: [homeChapter],
} as const satisfies StoryAlbum;

const [opening, reunion, adventures, travel] = reviewThroughTravel.chapters;
const [paris, journeys, echoes] = travel.pages;

export const reviewThroughHome = {
  ...reviewThroughTravel,
  id: 'our-story-chapters-1-5-review',
  assets: [...reviewThroughTravel.assets, ...homeAssets],
  chapters: [
    opening,
    reunion,
    adventures,
    {
      ...travel,
      pages: [paris, journeys, { ...echoes, turn: travelOutgoingTurn }],
    },
    homeChapter,
  ],
} as const satisfies StoryAlbum;
