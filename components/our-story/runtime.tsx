import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@/app/globals.css';
import './fonts/fonts.css';
import '@/components/shared/albumTransition.css';
import { composeStoryAlbum } from './composeStoryAlbum';
import { StoryExperience } from './StoryExperience';
import { completeStoryAlbum } from './storyAlbum';
import type { StoryImageSource } from '@/components/our-story/content';

const config = JSON.parse(
  document.getElementById('story-config')!.textContent!,
) as {
  images: Record<string, StoryImageSource>;
  remainingMs: number;
  fixture: boolean;
  localReview?: { chapter?: number; manual: boolean };
};
const album = composeStoryAlbum(completeStoryAlbum);
const resolveImage = (id: string) =>
  Object.hasOwn(config.images, id) ? config.images[id] : undefined;

function InvitationAlbum() {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    function expire() {
      if (!controller.signal.aborted) setUnavailable(true);
    }
    async function check() {
      try {
        const response = await fetch('/our-story/session', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.status !== 204) expire();
      } catch {
        // A temporary connection loss can recover on the next check.
      }
    }
    const expiry = window.setTimeout(expire, config.remainingMs);
    const interval = window.setInterval(check, 30_000);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      controller.abort();
      clearTimeout(expiry);
      clearInterval(interval);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, []);

  if (unavailable)
    return (
      <main className="site-shell" style={{ paddingBlock: '3rem' }}>
        <h1>Достъпът до албума вече не е наличен</h1>
        <p>Отворете отново личния линк от поканата, за да продължите.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- protected runtime uses full document navigation */}
        <a href="/">Обратно към поканата</a>
      </main>
    );
  return (
    <StoryExperience
      album={album}
      resolveLocalImage={resolveImage}
      prepareColdEntries
      initialChapterId={
        config.localReview?.chapter && config.localReview.chapter > 1
          ? album.chapters[config.localReview.chapter - 1]?.id
          : undefined
      }
      initiallyManual={config.localReview?.manual}
      guestLabel={
        config.localReview
          ? 'Локален преглед'
          : config.fixture
            ? 'Тестови изображения'
            : 'Нашата история'
      }
    />
  );
}

const root = document.getElementById('root');
if (root) flushSync(() => createRoot(root).render(<InvitationAlbum />));
