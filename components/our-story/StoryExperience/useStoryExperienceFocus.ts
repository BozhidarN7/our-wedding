import { type RefObject, useLayoutEffect, useRef } from 'react';
import type { AlbumExit } from '@/components/our-story/StoryAlbumExit';

export function useStoryExperienceFocus(
  active: boolean,
  browsing: DOMRectReadOnly | null | undefined,
  exit: AlbumExit | undefined,
) {
  const startButton = useRef<HTMLButtonElement>(null);
  const browseButton = useRef<HTMLButtonElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const focusTargetRef = useRef<RefObject<HTMLButtonElement | null>>(null);

  useLayoutEffect(() => {
    if (exit) return;
    focusTargetRef.current?.current?.focus({ preventScroll: true });
    focusTargetRef.current = null;
  }, [active, browsing, exit]);

  return { startButton, browseButton, playButton, focusTargetRef };
}
