import type { NextRequest } from 'next/server';
import type { StoryImageSource } from '@/components/our-story/content';
import { storySessionMaxAge } from '@/components/our-story/server/storyAccess';
import { storyMediaManifest } from '@/components/our-story/server/storyMediaManifest';
import {
  authorizedStorySession,
  storyPrivateHeaders,
} from '@/components/our-story/server/storyReaderResponse';

function html(body: string, status = 200, head = '') {
  return new Response(
    `<!doctype html><html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Сватбена покана</title>${head}</head><body>${body}</body></html>`,
    {
      status,
      headers: {
        ...storyPrivateHeaders,
        'Content-Type': 'text/html; charset=utf-8',
        'X-Frame-Options': 'DENY',
      },
    },
  );
}

function feedback(message: string, status: number) {
  return html(
    `<main><h1>${message}</h1><p>Отворете отново личния линк от поканата.</p><a href="/">Обратно към поканата</a></main>`,
    status,
  );
}

// Capture the mounted reader on the first paint of the new document.
const entrance = `
  <link rel="stylesheet" href="/our-story/runtime/story.css">
  <script type="module" blocking="render" src="/our-story/runtime/story.js"></script>`;

export function GET(request: NextRequest) {
  const session = authorizedStorySession(request);
  if (!session) return feedback('Достъпът до албума не е наличен', 404);
  try {
    const manifest = storyMediaManifest();
    const images: Record<string, StoryImageSource> = Object.create(null);
    for (const entry of manifest.entries) {
      if (entry.variant !== 'display') continue;
      images[entry.assetId] = {
        src: `/our-story/media/${entry.assetId}/display/${entry.sha256}`,
        width: entry.width,
        height: entry.height,
      };
    }
    for (const entry of manifest.entries) {
      if (entry.variant === 'film')
        images[entry.assetId].filmSrc =
          `/our-story/media/${entry.assetId}/film/${entry.sha256}`;
    }
    const chapter = request.nextUrl.searchParams.get('chapter') ?? '';
    const config = JSON.stringify({
      images,
      ...(manifest.mode === 'review' && {
        localReview: {
          chapter: /^[1-6]$/.test(chapter) ? Number(chapter) : undefined,
          manual: request.nextUrl.searchParams.has('manual'),
        },
      }),
      fixture: manifest.mode === 'fixture',
      remainingMs: Math.max(
        0,
        Number(session.split('.')[1]) + storySessionMaxAge * 1000 - Date.now(),
      ),
    }).replaceAll('<', '\\u003c');
    return html(
      `<div id="root"><main class="site-shell"><p>Ако не се отвори, опитайте да презаредите страницата.</p><a href="/">Обратно към поканата</a></main></div><script type="application/json" id="story-config">${config}</script>`,
      200,
      entrance,
    );
  } catch {
    return feedback('Албумът временно не е наличен', 503);
  }
}
