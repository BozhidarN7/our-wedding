export const wideStoryQuery = '(min-width: 64rem) and (min-height: 36rem)';

export type StoryLayout = 'wide' | 'compact';
export type SlotName = 'wide' | 'hero' | 'arrival' | 'closing';
export type Beat =
  'welcome' | 'dance' | 'travel' | 'return' | 'arrival' | 'closing';
export const clips = [
  'entrance',
  'turn',
  'dance',
  'walk',
  'celebrate',
] as const;
type Clip = (typeof clips)[number];
export type StoryRange = { beat: Beat; start: number; end: number };

export const entranceDuration = 4000;
const walkDistance = 0.55;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

export function advanceEntrance(time: number, clip: Clip, elapsed = 0) {
  return clip === 'entrance'
    ? Math.min(time + elapsed, entranceDuration)
    : entranceDuration;
}

export function selectMotionSlot<T>(
  slots: readonly { slot: T; near: boolean; visible: number; ready: boolean }[],
  current: T | null,
) {
  let selected: (typeof slots)[number] | undefined;
  for (const slot of slots) {
    if (!slot.near && slot.visible === 0) continue;
    if (
      !selected ||
      slot.visible > selected.visible ||
      (slot.visible === selected.visible && slot.slot === current)
    )
      selected = slot;
  }
  return selected?.ready ? selected.slot : null;
}

export function storyRanges(
  slot: SlotName,
  {
    viewport,
    maxScroll,
    top,
    height,
    invitation,
    details,
    closing,
  }: {
    viewport: number;
    maxScroll: number;
    top: number;
    height: number;
    invitation: number;
    details: number;
    closing: number;
  },
): StoryRange[] {
  if (slot === 'wide') {
    const dance = Math.max(0.08 * viewport, invitation - 0.88 * viewport);
    const danceEnd = Math.max(
      dance + 0.65 * viewport,
      invitation - 0.14 * viewport,
    );
    const travel = Math.max(danceEnd, details - 0.86 * viewport);
    const travelEnd = Math.max(travel + 1, details - 0.38 * viewport);
    const closingEnd = Math.max(
      travelEnd + 3,
      Math.min(maxScroll, closing - 0.3 * viewport),
    );
    const closingStart = Math.max(
      travelEnd,
      Math.min(closing - 0.86 * viewport, closingEnd - 0.42 * viewport),
    );
    const handoff = closingStart + (closingEnd - closingStart) * 0.62;
    return [
      {
        beat: 'welcome',
        start: Math.max(0, dance - 0.25 * viewport),
        end: dance,
      },
      { beat: 'dance', start: dance, end: danceEnd },
      { beat: 'travel', start: travel, end: travelEnd },
      { beat: 'return', start: closingStart, end: handoff },
      { beat: 'closing', start: handoff, end: closingEnd },
    ];
  }

  if (slot === 'hero') {
    // Leave enough visible scroll room for both half-turns without pinning the phone page.
    const firstVisible = top - 0.66 * viewport;
    const lastVisible = top - 0.02 * height;
    const end = Math.min(
      lastVisible,
      Math.max(firstVisible + 0.52 * viewport, invitation - 0.3 * viewport),
    );
    const reveal = top + height - viewport + 0.06 * height;
    const start = Math.max(
      firstVisible,
      Math.min(0.07 * viewport, 0.2 * end),
      Math.min(invitation - 0.8 * viewport, end - 0.52 * viewport),
      Math.min(reveal, end - 0.42 * viewport),
    );
    return [
      {
        beat: 'welcome',
        start: Math.max(0, top - 0.94 * viewport),
        end: start,
      },
      { beat: 'dance', start, end },
    ];
  }

  const end = Math.min(maxScroll, top - 0.41 * viewport);
  const start = Math.min(top - 0.89 * viewport, end - 1);
  return [{ beat: slot, start, end }];
}

export function storyPosition(ranges: readonly StoryRange[], scroll: number) {
  const range = ranges.findLast(({ start }) => scroll >= start) ?? ranges[0];
  return {
    beat: range.beat,
    progress: clamp(
      (scroll - range.start) / Math.max(1, range.end - range.start),
    ),
  };
}

export function storyTimeline(
  layout: StoryLayout,
  beat: Beat,
  progress: number,
) {
  const p = clamp(Number.isFinite(progress) ? progress : 0);
  const wide = layout === 'wide';
  let clip: Clip = 'entrance';
  let seek = 1;
  let stageX = wide ? -walkDistance / 2 : 0;
  const vignette = !wide && (beat === 'arrival' || beat === 'closing');
  const camera = {
    y: wide ? 0.91 : vignette ? 1.18 : 0.93,
    height: wide ? 2.42 : vignette ? 1.68 : 2.12,
    width: wide ? 2.24 : vignette ? 1.33 : 1.62,
  };

  switch (beat) {
    case 'dance': {
      const turnEnd = 0.23;
      clip = p < turnEnd ? 'turn' : 'dance';
      seek = p < turnEnd ? p / turnEnd : (p - turnEnd) / (1 - turnEnd);
      const emphasis = Math.sin(Math.PI * p) ** 2;
      camera.height -= emphasis * (wide ? 0.2 : 0.04);
      camera.y += emphasis * (wide ? 0.06 : 0.015);
      break;
    }
    case 'travel':
    case 'return': {
      const distance = walkDistance * smooth(p);
      stageX =
        beat === 'travel'
          ? distance - walkDistance / 2
          : walkDistance / 2 - distance;
      clip = 'walk';
      seek = (stageX + walkDistance / 2) / walkDistance;
      break;
    }
    case 'arrival':
      clip = 'walk';
      seek = 0.8 + 0.2 * smooth(p);
      stageX = walkDistance * (seek - 1);
      break;
    case 'closing':
      clip = 'celebrate';
      seek = p;
      break;
  }

  return { clip, seek: clamp(seek), weight: 1, stageX, camera };
}
