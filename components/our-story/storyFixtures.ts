import type { StoryAlbum, StoryAsset } from './content';
import { openingAlbumFixture } from './openingAlbumFixture';

const [chapter] = openingAlbumFixture.chapters;
const [note, walk, kiss, birthday] = chapter.pages;

export const chapterOneFixture = {
  ...openingAlbumFixture,
  chapters: [
    {
      ...chapter,
      pages: [
        note,
        walk,
        kiss,
        {
          ...birthday,
          turn: {
            id: 'c01-p04-birthday.turn',
            durationMs: 800,
            reducedMotion: 'hold-and-cut',
          },
        },
      ],
    },
    // A destination for the approved outgoing turn, not authored Chapter 2 content.
    {
      id: 'synthetic-after-chapter-1',
      title: 'Тестово продължение',
      pages: [
        {
          id: 'synthetic-destination',
          beats: [
            {
              id: 'synthetic-destination.hold',
              caption: 'Тестова страница',
              durationMs: 1000,
              composition: { layout: 'text' },
              reducedMotion: 'still',
            },
          ],
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

function syntheticPhoto(id: string): StoryAsset {
  return {
    id,
    kind: 'photo',
    approval: 'placeholder',
    description: 'Тестова композиция без архивна снимка',
    placeholderLabel: 'Тестова снимка',
  };
}

const montageFrames = [
  { assetId: 'frame-a', durationMs: 1000 },
  { assetId: 'frame-b', durationMs: 1200 },
  { assetId: 'frame-c', durationMs: 1300 },
];

export const montageFixture = {
  id: 'synthetic-montage',
  title: 'Тестов монтаж',
  assets: montageFrames.map(({ assetId }) => syntheticPhoto(assetId)),
  chapters: [
    {
      id: 'montage-chapter',
      title: 'Монтаж',
      pages: [
        {
          id: 'montage-page',
          caption: 'Един надпис за целия тестов монтаж.',
          beats: montageFrames.map(({ assetId, durationMs }) => ({
            id: `montage.${assetId}`,
            durationMs,
            revealMs: 200,
            composition: {
              layout: 'montage',
              prints: [{ assetId, role: 'montage', inspect: true }],
            },
            reducedMotion: 'cut',
          })),
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

export const groupedPhotosFixture = {
  id: 'synthetic-grouped-photos',
  title: 'Тестова група снимки',
  assets: ['group-a', 'group-b', 'group-c'].map(syntheticPhoto),
  chapters: [
    {
      id: 'grouped-chapter',
      title: 'Групирани снимки',
      pages: [
        {
          id: 'grouped-page',
          beats: [
            {
              id: 'grouped-page.reveal',
              durationMs: 2800,
              revealMs: 300,
              composition: {
                layout: 'scrapbook',
                prints: [
                  { assetId: 'group-a', role: 'collective', inspect: true },
                  { assetId: 'group-b', role: 'collective', inspect: true },
                  { assetId: 'group-c', role: 'collective', inspect: true },
                ],
              },
              reducedMotion: 'cut',
            },
            {
              id: 'grouped-page.hold',
              durationMs: 1000,
              composition: {
                layout: 'scrapbook',
                prints: [
                  { assetId: 'group-a', role: 'collective' },
                  { assetId: 'group-b', role: 'collective' },
                  { assetId: 'group-c', role: 'collective' },
                ],
              },
              reducedMotion: 'still',
            },
          ],
        },
        {
          id: 'grouped-encore',
          beats: [
            {
              id: 'grouped-encore.reveal',
              durationMs: 2000,
              composition: {
                layout: 'single',
                prints: [{ assetId: 'group-a', role: 'hero', inspect: true }],
              },
              reducedMotion: 'cut',
            },
          ],
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;
