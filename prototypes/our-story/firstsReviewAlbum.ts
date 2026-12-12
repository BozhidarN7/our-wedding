import { consecutiveReviewAlbum } from './reunionReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import {
  firstsAssets,
  firstsChapter,
  firstsOutgoingTurn,
} from '@/components/our-story/firstsChapter';
import { reunionOutgoingTurn } from '@/components/our-story/reunionChapter';

export const firstsReviewAlbum = {
  id: 'our-story-chapter-3-review',
  title: consecutiveReviewAlbum.title,
  cover: consecutiveReviewAlbum.cover,
  assets: firstsAssets,
  chapters: [firstsChapter],
  endpaperTurn: firstsOutgoingTurn,
} as const satisfies StoryAlbum;

const [opening, reunion] = consecutiveReviewAlbum.chapters;
const [birthday, snow, may] = reunion.pages;

export const reviewThroughFirsts = {
  ...consecutiveReviewAlbum,
  id: 'our-story-chapters-1-3-review',
  assets: [...consecutiveReviewAlbum.assets, ...firstsAssets],
  chapters: [
    opening,
    {
      ...reunion,
      pages: [birthday, snow, { ...may, turn: reunionOutgoingTurn }],
    },
    firstsChapter,
  ],
  endpaperTurn: firstsOutgoingTurn,
} as const satisfies StoryAlbum;
