import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import type {
  StoryAlbum,
  StoryImageSource,
} from '../../components/our-story/content';
import {
  cinematicOpeningFixture,
  openingAlbumFixture,
} from '../../components/our-story/openingAlbumFixture';
import { CompositionPreview } from './CompositionPreview';
import { firstsReviewAlbum, reviewThroughFirsts } from './firstsReviewAlbum';
import { OpeningPreview } from './OpeningPreview';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from './reunionReviewAlbum';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
const chapter = params.get('chapter');
const reviewByChapter = new Map<
  string,
  StoryAlbum & { cover: NonNullable<StoryAlbum['cover']> }
>([
  ['1', cinematicOpeningFixture],
  ['2', reunionReviewAlbum],
  ['3', firstsReviewAlbum],
]);
const chapterAlbum = reviewByChapter.get(chapter ?? '');
const combinedAlbum =
  params.get('chapters') === '1-2'
    ? consecutiveReviewAlbum
    : reviewThroughFirsts;
const reviewAlbum = chapterAlbum ?? combinedAlbum;
const firstChapterNumber = chapterAlbum ? Number(chapter) : 1;
const chapterLabel = chapterAlbum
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
        album={chapter === '1' ? openingAlbumFixture : reviewAlbum}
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
