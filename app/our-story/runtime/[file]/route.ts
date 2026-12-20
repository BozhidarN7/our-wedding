import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { NextRequest } from 'next/server';
import {
  authorizedStorySession,
  storyPrivateHeaders,
} from '@/components/our-story/server/storyReaderResponse';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ file: string }> },
) {
  if (!authorizedStorySession(request))
    return new Response(null, { status: 404, headers: storyPrivateHeaders });
  const { file } = await params;
  if (file !== 'story.js' && file !== 'story.css')
    return new Response(null, { status: 404, headers: storyPrivateHeaders });
  try {
    const data = await readFile(
      join(process.cwd(), 'build/our-story-runtime', file),
    );
    return new Response(new Uint8Array(data), {
      headers: {
        ...storyPrivateHeaders,
        'Content-Type':
          file === 'story.js'
            ? 'text/javascript; charset=utf-8'
            : 'text/css; charset=utf-8',
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: storyPrivateHeaders });
  }
}
