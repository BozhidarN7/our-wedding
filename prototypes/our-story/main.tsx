import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import type { StoryImageSource } from '../../components/our-story/content';
import { openingAlbumFixture } from '../../components/our-story/openingAlbumFixture';
import { CompositionPreview } from './CompositionPreview';
import { OpeningPreview } from './OpeningPreview';
import {
  consecutiveReviewAlbum,
  reunionReviewAlbum,
} from './reunionReviewAlbum';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
const chapter = params.get('chapter');
const reunionOnly = chapter === '2';
const openingOnly = chapter === '1';
const reviewAlbum = reunionOnly
  ? reunionReviewAlbum
  : openingOnly
    ? undefined
    : consecutiveReviewAlbum;
const firstChapterNumber = reunionOnly ? 2 : 1;
const chapterLabel = reunionOnly
  ? 'Глава 2'
  : openingOnly
    ? 'Глава 1'
    : 'Глави 1–2';
declare const __LOCAL_STORY_IMAGES__: Record<
  string,
  StoryImageSource | undefined
>;
const resolveLocalImage = (id: string) => __LOCAL_STORY_IMAGES__[id];

if (root) {
  createRoot(root).render(
    params.has('compositions') ? (
      <CompositionPreview />
    ) : params.has('manual') ? (
      <StoryAlbumReader
        album={reviewAlbum ?? openingAlbumFixture}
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
