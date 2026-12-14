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
const reviewByChapter = new Map<string, ReviewAlbum>([
  ['1', cinematicOpeningFixture],
  ['2', reunionReviewAlbum],
  ['3', adventuresReviewAlbum],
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
  chapterAlbum === homeToProposalReview
    ? 'Глави 5–6'
    : chapterAlbum === travelToHomeReview
      ? 'Глави 4–5'
      : chapterAlbum
        ? `Глава ${firstChapterNumber}`
        : `Глави 1–${combinedAlbum.chapters.length}`;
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
