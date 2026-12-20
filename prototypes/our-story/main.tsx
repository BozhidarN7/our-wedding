import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import type {
  StoryAlbum,
  StoryImageSource,
} from '../../components/our-story/content';
import { cinematicOpeningFixture } from '../../components/our-story/openingAlbumFixture';
import { chapterPageReview } from './chapterPageReview';
import { CompositionPreview } from './CompositionPreview';
import {
  adventuresReviewAlbum,
  reviewThroughAdventures,
} from './adventuresReviewAlbum';
import {
  homeReviewAlbum,
  reviewThroughHome,
  travelToHomeReview,
} from './homeReviewAlbum';
import { OpeningPreview } from './OpeningPreview';
import {
  completeReviewAlbum,
  homeToProposalReview,
  proposalReviewAlbum,
} from './proposalReviewAlbum';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from './reunionReviewAlbum';
import { reviewThroughTravel, travelReviewAlbum } from './travelReviewAlbum';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
const chapter = params.get('chapter');
type ReviewAlbum = StoryAlbum & { cover: NonNullable<StoryAlbum['cover']> };
const singleChapter = params.has('manual') || params.has('solo');
const soloAlbums = [
  cinematicOpeningFixture,
  reunionReviewAlbum,
  adventuresReviewAlbum,
  travelReviewAlbum,
] as const;
function previewPair(start: 0 | 1 | 2): ReviewAlbum {
  if (singleChapter) return soloAlbums[start];
  return {
    ...completeReviewAlbum,
    opening: start === 0 ? cinematicOpeningFixture.opening : undefined,
    chapters: [
      completeReviewAlbum.chapters[start],
      soloAlbums[start + 1].chapters[0],
    ],
    endpaperTurn: undefined,
  };
}
const reviewByChapter = new Map<string, ReviewAlbum>([
  ['1', previewPair(0)],
  ['2', previewPair(1)],
  ['3', previewPair(2)],
  [
    '4',
    params.has('manual') || params.has('solo')
      ? travelReviewAlbum
      : travelToHomeReview,
  ],
  [
    '5',
    params.has('manual') || params.has('solo')
      ? homeReviewAlbum
      : homeToProposalReview,
  ],
  ['6', proposalReviewAlbum],
]);
const chapterAlbum = reviewByChapter.get(chapter ?? '');
const earlierCuts = new Map<string, ReviewAlbum>([
  ['1-2', consecutiveReviewAlbum],
  ['1-3', reviewThroughAdventures],
  ['1-4', reviewThroughTravel],
  ['1-5', reviewThroughHome],
]);
const combinedAlbum =
  earlierCuts.get(params.get('chapters') ?? '') ?? completeReviewAlbum;
const reviewAlbum = chapterPageReview(chapterAlbum ?? combinedAlbum);
const firstChapterNumber = chapterAlbum ? Number(chapter) : 1;
const chapterLabel =
  reviewAlbum.chapters.length === 1
    ? `Глава ${firstChapterNumber}`
    : `Глави ${firstChapterNumber}–${firstChapterNumber + reviewAlbum.chapters.length - 1}`;
declare const __LOCAL_STORY_IMAGES__: Record<
  string,
  StoryImageSource | undefined
>;
const resolveLocalImage = (id: string) => __LOCAL_STORY_IMAGES__[id];

if (root) {
  document.title = `${reviewAlbum.title} · ${chapterLabel}`;
  createRoot(root).render(
    params.has('compositions') ? (
      <CompositionPreview />
    ) : params.has('manual') ? (
      <StoryAlbumReader
        album={reviewAlbum}
        firstChapterNumber={firstChapterNumber}
        previewLabel={`${chapterLabel} · Локален преглед`}
        resolveLocalImage={resolveLocalImage}
      />
    ) : (
      <OpeningPreview
        album={reviewAlbum}
        firstChapterNumber={firstChapterNumber}
        resolveLocalImage={resolveLocalImage}
      />
    ),
  );
}
