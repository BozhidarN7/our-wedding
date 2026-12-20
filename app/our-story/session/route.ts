import type { NextRequest } from 'next/server';
import {
  authorizedStorySession,
  storyPrivateHeaders,
} from '@/components/our-story/server/storyReaderResponse';

export function GET(request: NextRequest) {
  return new Response(null, {
    status: authorizedStorySession(request) ? 204 : 404,
    headers: storyPrivateHeaders,
  });
}
