import type { NextRequest } from 'next/server';
import sharp from 'sharp';
import { storyMediaManifest } from '@/components/our-story/server/storyMediaManifest';
import { readStoryMedia } from '@/components/our-story/server/storyMediaStorage';
import {
  authorizedStorySession,
  storyPrivateHeaders,
} from '@/components/our-story/server/storyReaderResponse';

export async function GET(request: NextRequest) {
  const headers = storyPrivateHeaders;
  if (!authorizedStorySession(request))
    return new Response(null, { status: 404, headers });
  try {
    const { entries, mode } = storyMediaManifest();
    const portrait = entries.find(
      (entry) =>
        entry.assetId === 'a01-portrait' && entry.variant === 'display',
    );
    if (!portrait) return new Response(null, { status: 404, headers });
    const stream = await readStoryMedia(portrait, mode, false, request.signal);
    if (!stream) throw new Error('Missing portrait');
    const thumbnail = await sharp(await new Response(stream).arrayBuffer())
      .resize({ width: 192, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return new Response(new Uint8Array(thumbnail), {
      headers: { ...headers, 'Content-Type': 'image/webp' },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
