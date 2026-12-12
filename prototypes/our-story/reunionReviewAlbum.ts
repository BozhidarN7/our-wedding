import type { StoryAlbum } from '@/components/our-story/content';
import { cinematicOpeningFixture } from '@/components/our-story/openingAlbumFixture';
import {
  reunionAssets,
  reunionChapter,
  reunionOutgoingTurn,
} from '@/components/our-story/reunionChapter';

const [openingChapter] = cinematicOpeningFixture.chapters;
const [note, walk, kiss, birthday] = openingChapter.pages;

export const reunionReviewAlbum = {
  id: 'our-story-chapter-2-review',
  title: cinematicOpeningFixture.title,
  cover: cinematicOpeningFixture.cover,
  assets: reunionAssets,
  endpaperTurn: reunionOutgoingTurn,
  chapters: [reunionChapter],
} as const satisfies StoryAlbum;

export const consecutiveReviewAlbum = {
  ...reunionReviewAlbum,
  id: 'our-story-chapters-1-2-review',
  assets: [...cinematicOpeningFixture.assets, ...reunionAssets],
  opening: cinematicOpeningFixture.opening,
  chapters: [
    {
      ...openingChapter,
      pages: [
        note,
        walk,
        kiss,
        { ...birthday, turn: cinematicOpeningFixture.endpaperTurn },
      ],
    },
    reunionChapter,
  ],
} as const satisfies StoryAlbum;
