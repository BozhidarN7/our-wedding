import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { StoryAlbumReader } from '../../components/our-story/StoryAlbumReader';
import { openingAlbumFixture } from '../../components/our-story/openingAlbumFixture';

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(
    <StoryAlbumReader
      album={openingAlbumFixture}
      previewLabel="Локален макет"
    />,
  );
}
