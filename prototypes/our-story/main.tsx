import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import type { StoryImageSource } from '../../components/our-story/content';
import { openingAlbumFixture } from '../../components/our-story/openingAlbumFixture';
import { CompositionPreview } from './CompositionPreview';
import { OpeningPreview } from './OpeningPreview';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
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
        album={openingAlbumFixture}
        previewLabel="Глава 1 · Локален преглед"
        resolveLocalImage={resolveLocalImage}
      />
    ) : (
      <OpeningPreview resolveLocalImage={resolveLocalImage} />
    ),
  );
}
