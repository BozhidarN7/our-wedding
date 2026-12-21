import type { PlaybackClock } from './playbackClock';
import type { getPhotoPositions, resolvePosition } from './timeline';

export type PlaybackFrame = NonNullable<ReturnType<typeof resolvePosition>>;
export type PhotoPosition = ReturnType<typeof getPhotoPositions>[number];
export type PlaybackStatus =
  | 'idle'
  | 'preparing'
  | 'playing'
  | 'paused'
  | 'inspecting'
  | 'turning'
  | 'completed'
  | 'exited';

export type PlaybackSnapshot = {
  readonly status: PlaybackStatus;
  readonly interval: PlaybackFrame['interval'] | null;
  readonly inspection: PhotoPosition | null;
  readonly showSettledBeat: boolean;
};

export type PlaybackOptions = {
  clock?: PlaybackClock;
  initialPositionMs?: number;
  // Rejection returns to the cover for retry.
  prepare?: (signal: AbortSignal) => Promise<void>;
  // An explicit move may require a destination to be ready before starting its clock.
  prepareDestination?: (
    interval: PlaybackFrame['interval'],
    signal: AbortSignal,
  ) => Promise<void> | undefined;
  preserveInspectionPosition?: (chapterId: string) => boolean;
};
