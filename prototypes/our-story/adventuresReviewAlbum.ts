import { consecutiveReviewAlbum } from './reunionReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import {
  adventuresAssets,
  adventuresChapter,
} from '@/components/our-story/adventuresChapter';
import { reunionOutgoingTurn } from '@/components/our-story/reunionChapter';

export const adventuresReviewAlbum = {
  id: 'our-story-chapter-3-review',
  title: consecutiveReviewAlbum.title,
  cover: consecutiveReviewAlbum.cover,
  assets: adventuresAssets,
  chapters: [adventuresChapter],
} as const satisfies StoryAlbum;

const [opening, reunion] = consecutiveReviewAlbum.chapters;
const [reunionPage] = reunion.pages;

export const reviewThroughAdventures = {
  ...consecutiveReviewAlbum,
  id: 'our-story-chapters-1-3-review',
  assets: [...consecutiveReviewAlbum.assets, ...adventuresAssets],
  chapters: [
    opening,
    {
      ...reunion,
      pages: [{ ...reunionPage, turn: reunionOutgoingTurn }],
    },
    adventuresChapter,
  ],
} as const satisfies StoryAlbum;
