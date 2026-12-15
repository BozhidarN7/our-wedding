import { isComposing } from '@ui-sdk/core';
import type { KeyboardEvent } from 'react';

export function handleReaderKeys(
  event: KeyboardEvent<HTMLElement>,
  close: () => void,
  turn?: (direction: -1 | 1) => void,
) {
  if (
    event.defaultPrevented ||
    (event.target instanceof Element &&
      event.target.closest('[data-story-photo-detail]')) ||
    isComposing(event.nativeEvent) ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;

  if (event.key === 'Escape') {
    event.preventDefault();
    close();
  } else if (
    turn &&
    (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
  ) {
    event.preventDefault();
    if (!event.repeat) turn(event.key === 'ArrowLeft' ? -1 : 1);
  }
}
