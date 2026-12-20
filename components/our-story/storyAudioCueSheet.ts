import { type StoryTimeline, getTotalDuration } from './timeline';

type ScoreSegment = {
  assetId: string;
  startMs: number;
  endMs: number;
  trackOffsetMs: number;
  fadeStartMs?: number;
  fadeDurationMs?: number;
};

export function compileStoryAudioCueSheet(timeline: StoryTimeline) {
  const segments: ScoreSegment[] = [];
  const endMs = getTotalDuration(timeline);
  let active: ScoreSegment | undefined;

  for (const { positionMs, cue } of timeline.audioCues) {
    if (cue.action === 'start') {
      if (active) active.endMs = Math.min(active.endMs, positionMs);
      active = {
        assetId: cue.assetId,
        startMs: positionMs,
        endMs,
        trackOffsetMs: cue.trackOffsetMs ?? 0,
      };
      segments.push(active);
    } else if (
      active?.assetId === cue.assetId &&
      active.fadeStartMs === undefined &&
      positionMs < active.endMs
    ) {
      active.fadeStartMs = positionMs;
      active.fadeDurationMs = cue.durationMs;
      active.endMs = Math.min(active.endMs, positionMs + cue.durationMs);
    }
  }

  return segments.filter((segment) => segment.startMs < segment.endMs);
}

export function resolveStoryAudioPosition(
  sheet: readonly Readonly<ScoreSegment>[],
  positionMs: number,
) {
  const segment = sheet.findLast(({ startMs }) => startMs <= positionMs);
  if (!segment || positionMs >= segment.endMs) return null;

  const { startMs, trackOffsetMs, fadeStartMs, fadeDurationMs } = segment;
  return {
    segment,
    timeSeconds: (trackOffsetMs + positionMs - startMs) / 1000,
    gain:
      fadeStartMs !== undefined && fadeDurationMs !== undefined
        ? 1 - Math.max(0, positionMs - fadeStartMs) / fadeDurationMs
        : 1,
  };
}

export function decideStoryAudioCorrection(
  driftSeconds: number,
  canSeek: boolean,
) {
  if (Math.abs(driftSeconds) >= 0.4 && canSeek)
    return { type: 'seek' } as const;
  const rate =
    Math.abs(driftSeconds) <= 0.08
      ? 1
      : 1 + Math.max(-0.03, Math.min(0.03, driftSeconds / 8));
  return { type: 'rate', rate } as const;
}
