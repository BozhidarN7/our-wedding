import { isComposing } from '@ui-sdk/core';
import type { KeyboardEvent } from 'react';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export function handlePreviewKeys(
  event: KeyboardEvent<HTMLElement>,
  playback: StoryPlayback,
  close: () => void,
  focusPlay: () => void,
) {
  if (
    event.defaultPrevented ||
    isComposing(event.nativeEvent) ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;

  if (event.key === 'Escape') {
    if (playback.getSnapshot().status === 'inspecting') {
      playback.closeInspection();
      focusPlay();
    } else close();
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    if (!event.repeat) {
      if (event.key === 'ArrowLeft') playback.previousPage();
      else playback.nextPage();
    }
  } else return;
  event.preventDefault();
}
