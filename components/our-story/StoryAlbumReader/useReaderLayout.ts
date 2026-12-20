import { useEffect, useSyncExternalStore } from 'react';
import { type MemorySpread, memorySpreads } from './memorySpreads';
import type { StoryImageResolver } from '@/components/our-story/content';
const spreadQuery = '(min-width: 48rem)';
function subscribeToSpread(onChange: () => void) {
  const query = window.matchMedia?.(spreadQuery);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

export function useWideReader() {
  return useSyncExternalStore(
    subscribeToSpread,
    () => window.matchMedia?.(spreadQuery).matches ?? true,
    () => true,
  );
}
export function useAdjacentPrints(
  memory: MemorySpread | undefined,
  resolveLocalImage?: StoryImageResolver,
) {
  useEffect(() => {
    if (!memory || !resolveLocalImage) return;
    const index = memorySpreads.indexOf(memory);
    for (const adjacent of [
      memorySpreads[index - 1],
      memorySpreads[index + 1],
    ]) {
      if (!adjacent) continue;
      for (const [id] of [...adjacent.left, ...adjacent.right]) {
        const source = resolveLocalImage(id);
        if (source) {
          const image = new Image();
          image.src = source.src;
        }
      }
    }
  }, [memory, resolveLocalImage]);
}
