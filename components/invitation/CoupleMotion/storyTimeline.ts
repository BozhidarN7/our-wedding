export const wideStoryQuery = '(min-width: 64rem) and (min-height: 36rem)';

export type StoryProfile = 'wide' | 'compact';
export const clips = [
  'entrance',
  'turn',
  'dance',
  'underarm-spin',
  'cross-body',
  'dip',
] as const;
type Clip = (typeof clips)[number];
type Beat = Exclude<Clip, 'entrance' | 'dip'> | 'welcome' | 'finale';
export type StoryRange = { beat: Beat; start: number; end: number };

export const entranceDuration = 4000;
// The authored entrance finishes the handclasp at 3.04s, after the lead-in.
export const entranceClaspTime = 3040;
const waltzHoldEnd = 0.8;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function advanceEntrance(time: number, clip: Clip, elapsed = 0) {
  return clip === 'entrance'
    ? Math.min(time + elapsed, entranceDuration)
    : entranceDuration;
}

export function storyRanges(
  profile: StoryProfile,
  {
    viewport,
    maxScroll,
    openingBottom,
    invitation,
  }: {
    viewport: number;
    maxScroll: number;
    openingBottom: number;
    invitation: number;
  },
): StoryRange[] {
  const opening =
    profile === 'wide'
      ? Math.max(0.08 * viewport, invitation - 0.88 * viewport)
      : Math.max(
          0.1 * viewport,
          openingBottom - 0.9 * viewport,
          invitation - viewport,
        );
  const start = Math.max(0, Math.min(opening, maxScroll * 0.5));
  if (maxScroll <= 0) return [{ beat: 'welcome', start: 0, end: 0 }];

  const remaining = maxScroll - start;
  const turnEnd = start + Math.min(0.28 * viewport, 0.25 * remaining);
  const finaleStart = maxScroll - Math.min(0.9 * viewport, 0.3 * remaining);
  const danceLength = finaleStart - turnEnd;
  const spinStart = turnEnd + danceLength * 0.28;
  const spinEnd = turnEnd + danceLength * 0.44;
  const crossStart = turnEnd + danceLength * 0.57;
  const crossEnd = turnEnd + danceLength * 0.78;

  function waltz(start: number, end: number): StoryRange[] {
    const cycles = Math.max(1, Math.round((end - start) / (1.25 * viewport)));
    return Array.from({ length: cycles }, (_, index) => ({
      beat: 'dance',
      start: start + (index / cycles) * (end - start),
      end:
        index + 1 === cycles
          ? end
          : start + ((index + 1) / cycles) * (end - start),
    }));
  }

  return [
    { beat: 'welcome', start: 0, end: start },
    { beat: 'turn', start, end: turnEnd },
    ...waltz(turnEnd, spinStart),
    { beat: 'underarm-spin', start: spinStart, end: spinEnd },
    ...waltz(spinEnd, crossStart),
    { beat: 'cross-body', start: crossStart, end: crossEnd },
    ...waltz(crossEnd, finaleStart),
    { beat: 'finale', start: finaleStart, end: maxScroll },
  ];
}

export function storyPosition(ranges: readonly StoryRange[], scroll: number) {
  const range = ranges.findLast(({ start }) => scroll >= start) ?? ranges[0];
  return {
    beat: range.beat,
    progress: clamp((scroll - range.start) / (range.end - range.start || 1)),
  };
}

export function storyTimeline(
  profile: StoryProfile,
  beat: Beat,
  progress: number,
) {
  const p = clamp(Number.isFinite(progress) ? progress : 0);
  const wide = profile === 'wide';
  const camera = {
    y: wide ? 0.91 : 0.93,
    height: wide ? 2.42 : 2.65,
    width: wide ? 2.24 : 1.86,
  };
  let clip: Clip = 'entrance';
  let seek = 1;

  switch (beat) {
    case 'turn':
    case 'underarm-spin':
    case 'cross-body':
      clip = beat;
      seek = p;
      break;
    case 'dance':
      clip = 'dance';
      seek = p * waltzHoldEnd;
      break;
    case 'finale': {
      clip = 'dip';
      seek = p;
      const emphasis = p * p * (3 - 2 * p);
      camera.height -= emphasis * (wide ? 0.35 : 0.15);
      camera.width -= emphasis * (wide ? 0.24 : 0.06);
      camera.y -= emphasis * (wide ? 0.045 : 0.11);
      break;
    }
  }

  return { clip, seek, stageX: wide ? -0.275 : 0, camera };
}
