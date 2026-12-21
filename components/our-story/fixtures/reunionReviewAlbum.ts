import type { StoryAlbum } from '@/components/our-story/content';
import {
  openingAlbumFixture,
  openingOutgoingTurn,
} from '@/components/our-story/openingAlbumFixture';
import {
  reunionAssets,
  reunionChapter,
} from '@/components/our-story/reunionChapter';

const [openingChapter] = openingAlbumFixture.chapters;
const [note, birthday] = openingChapter.pages;

export const reunionReviewAlbum = {
  id: 'our-story-chapter-2-review',
  title: openingAlbumFixture.title,
  cover: openingAlbumFixture.cover,
  assets: reunionAssets,
  chapters: [reunionChapter],
} as const satisfies StoryAlbum;

export const consecutiveReviewAlbum = {
  ...reunionReviewAlbum,
  id: 'our-story-chapters-1-2-review',
  assets: [...openingAlbumFixture.assets, ...reunionAssets],
  opening: openingAlbumFixture.opening,
  chapters: [
    {
      ...openingChapter,
      pages: [note, { ...birthday, turn: openingOutgoingTurn }],
    },
    reunionChapter,
  ],
} as const satisfies StoryAlbum;
