import { composeStoryAlbum } from './composeStoryAlbum';
import {
  openingAlbumFixture,
  openingOutgoingTurn,
} from './openingAlbumFixture';
import {
  reunionAssets,
  reunionChapter,
  reunionOutgoingTurn,
} from './reunionChapter';
import {
  adventuresAssets,
  adventuresChapter,
  adventuresOutgoingTurn,
} from './adventuresChapter';
import {
  travelAssets,
  travelChapter,
  travelOutgoingTurn,
} from './travelChapter';
import { homeAssets, homeChapter, homeOutgoingTurn } from './homeChapter';
import {
  proposalAssets,
  proposalChapter,
  proposalClose,
  proposalRecapIds,
} from './proposalChapter';
import type { StoryAlbum } from './content';

const [opening] = openingAlbumFixture.chapters;
const [note, birthday] = opening.pages;
const [reunionPage] = reunionChapter.pages;
const [adventuresPage] = adventuresChapter.pages;
const [travelPage] = travelChapter.pages;
const [homePage] = homeChapter.pages;
const firstThreeAssets = [
  ...openingAlbumFixture.assets,
  ...reunionAssets,
  ...adventuresAssets,
];
const previousAssetIds = new Set(firstThreeAssets.map(({ id }) => id));
const priorAlbum = {
  id: 'our-story',
  title: openingAlbumFixture.title,
  cover: openingAlbumFixture.cover,
  opening: openingAlbumFixture.opening,
  assets: [
    ...firstThreeAssets,
    ...travelAssets.filter(({ id }) => !previousAssetIds.has(id)),
    ...homeAssets,
  ],
  chapters: [
    { ...opening, pages: [note, { ...birthday, turn: openingOutgoingTurn }] },
    {
      ...reunionChapter,
      pages: [{ ...reunionPage, turn: reunionOutgoingTurn }],
    },
    {
      ...adventuresChapter,
      pages: [{ ...adventuresPage, turn: adventuresOutgoingTurn }],
    },
    { ...travelChapter, pages: [{ ...travelPage, turn: travelOutgoingTurn }] },
    { ...homeChapter, pages: [{ ...homePage, turn: homeOutgoingTurn }] },
  ],
} as const satisfies StoryAlbum;

const priorAssets = composeStoryAlbum(priorAlbum).assets;
const recapAssets = proposalRecapIds.map((id) => {
  const asset = priorAssets.find((item) => item.id === id);
  if (!asset) throw new Error(`Missing proposal recap asset: ${id}`);
  return asset;
});

export const completeStoryAlbum = {
  ...priorAlbum,
  assets: [
    ...priorAlbum.assets,
    ...recapAssets.filter(
      ({ id }) => !priorAlbum.assets.some((asset) => asset.id === id),
    ),
    ...proposalAssets,
  ],
  chapters: [...priorAlbum.chapters, proposalChapter],
  endpaperTurn: proposalClose,
} as const satisfies StoryAlbum;
