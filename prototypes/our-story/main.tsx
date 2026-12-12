import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import { openingAlbumFixture } from '../../components/our-story/openingAlbumFixture';
import { CompositionPreview } from './CompositionPreview';

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(
    new URLSearchParams(location.search).has('compositions') ? (
      <CompositionPreview />
    ) : (
      <StoryAlbumReader
        album={openingAlbumFixture}
        previewLabel="Локален макет"
      />
    ),
  );
}
