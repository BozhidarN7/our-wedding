import type { PlaybackFrame, PlaybackSnapshot } from './playbackTypes';
import { type StoryTimeline, getPhotoPositions } from './timeline';

export function resolvePhotoInspection(
  timeline: StoryTimeline,
  frame: PlaybackFrame | null,
  snapshot: PlaybackSnapshot,
) {
  if (!frame || frame.interval.kind === 'opening') return;
  const { status } = snapshot;
  const canInspect =
    status === 'paused' ||
    status === 'inspecting' ||
    (status === 'completed' && frame.interval.kind === 'beat');
  if (!canInspect) return;

  const photos = getPhotoPositions(timeline, frame.interval.pageId);
  const positionMs = frame.positionMs;
  const latest = photos.findLast((photo) => photo.positionMs <= positionMs);
  const index = snapshot.inspection
    ? photos.indexOf(snapshot.inspection)
    : photos.findIndex((photo) => photo.positionMs === latest?.positionMs);
  return photos.length ? { photos, index: Math.max(0, index) } : undefined;
}
