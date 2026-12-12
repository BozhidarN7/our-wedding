import { reviewThroughFirsts } from './firstsReviewAlbum';
import type { StoryAlbum } from '@/components/our-story/content';
import { firstsOutgoingTurn } from '@/components/our-story/firstsChapter';
import {
  travelAssets,
  travelChapter,
  travelOutgoingTurn,
  travelReturnBeat,
} from '@/components/our-story/travelChapter';

export const travelReviewAlbum = {
  id: 'our-story-chapter-4-review',
  title: reviewThroughFirsts.title,
  cover: reviewThroughFirsts.cover,
  assets: travelAssets,
  chapters: [travelChapter],
  endpaperTurn: travelOutgoingTurn,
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
  endpaperTurn: travelOutgoingTurn,
} as const satisfies StoryAlbum;

// In manual review, print the closing line opposite the last scrapbook.
export function spreadTravelReview(album: StoryAlbum): StoryAlbum {
  const [paris, journeys, echoes] = travelChapter.pages;
  return {
    ...album,
    chapters: album.chapters.map((chapter) =>
      chapter.id === travelChapter.id
        ? {
            ...chapter,
            pages: [
              paris,
              journeys,
              { ...echoes, beats: echoes.beats.slice(0, -1) },
              {
                id: 'c04-manual-return',
                title: 'Към дома',
                date: travelReturnBeat.date,
                dateTime: '2023-09',
                caption: travelReturnBeat.caption,
                beats: [{ ...travelReturnBeat, date: undefined }],
              },
            ],
          }
        : chapter,
    ),
  };
}
