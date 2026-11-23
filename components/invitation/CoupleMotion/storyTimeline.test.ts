import { expect, test } from 'vitest';
import {
  advanceEntrance,
  entranceDuration,
  selectMotionSlot,
  storyPosition,
  storyRanges,
  storyTimeline,
} from './storyTimeline';

const measurements = {
  viewport: 800,
  maxScroll: 2800,
  top: 600,
  height: 450,
  invitation: 1130,
  details: 1800,
  closing: 3050,
};

test('resolves the same authored pose in reverse and skips intermediate beats on jumps', () => {
  const ranges = storyRanges('wide', measurements);
  const at = (scroll: number) => {
    const { beat, progress } = storyPosition(ranges, scroll);
    return storyTimeline('wide', beat, progress);
  };
  const forward = [0, 530, 750, 1250, 1800, 2520, 2800];
  expect(forward.map(at)).toEqual([...forward].reverse().map(at).reverse());
  expect(at(0)).toMatchObject({ clip: 'entrance', seek: 1 });
  expect(at(750).clip).toBe('dance');
  expect(at(1800)).toEqual(at(2100));
  expect(at(2800)).toMatchObject({ clip: 'celebrate', seek: 1 });
});

test('the once-per-visit entrance holds after playback or a jump to later choreography', () => {
  const started = advanceEntrance(0, 'entrance', 800);
  expect(started).toBe(800);
  expect(advanceEntrance(started, 'entrance')).toBe(started);
  expect(advanceEntrance(started, 'entrance', entranceDuration)).toBe(
    entranceDuration,
  );
  for (const clip of ['turn', 'dance', 'walk', 'celebrate'] as const) {
    const skipped = advanceEntrance(started, clip);
    expect(skipped).toBe(entranceDuration);
    expect(advanceEntrance(skipped, 'entrance')).toBe(entranceDuration);
  }
});

test('calibrates travel phase to path distance and joins adjacent endpoint frames', () => {
  const start = storyTimeline('wide', 'travel', -2);
  const arrived = storyTimeline('wide', 'travel', 2);
  expect(arrived.stageX - start.stageX).toBeCloseTo(0.55);
  expect(start.stageX).toBe(storyTimeline('wide', 'dance', 1).stageX);
  expect(storyTimeline('wide', 'return', 0)).toEqual(arrived);
  expect(storyTimeline('wide', 'return', 1)).toEqual(start);
  expect(storyTimeline('wide', 'closing', 0).stageX).toBe(start.stageX);
  for (const p of [0, 0.1, 0.4, 0.7, 1]) {
    const forward = storyTimeline('wide', 'travel', p);
    expect(forward.seek).toBeCloseTo((forward.stageX - start.stageX) / 0.55);
    expect(storyTimeline('wide', 'return', 1 - p).stageX).toBeCloseTo(
      forward.stageX,
    );
  }
});

test.each([
  ['wide', 'wide'],
  ['compact', 'hero'],
] as const)(
  'gives the %s layout time for the entire waltz, including the release',
  (layout, slot) => {
    const [welcome, dance] = storyRanges(slot, measurements);
    expect(welcome.end).toBe(dance.start);
    expect(dance.end - dance.start).toBeGreaterThanOrEqual(
      (slot === 'wide' ? 0.65 : 0.42) * measurements.viewport,
    );
    if (slot === 'hero')
      expect(dance.end).toBeLessThanOrEqual(measurements.top);
    const at = (p: number) => {
      const { beat, progress } = storyPosition(
        [welcome, dance],
        dance.start + p * (dance.end - dance.start),
      );
      return storyTimeline(layout, beat, progress);
    };
    expect(storyTimeline(layout, 'welcome', 0)).toEqual(
      storyTimeline(layout, 'welcome', 1),
    );
    expect(storyTimeline(layout, 'welcome', 1)).toMatchObject({
      clip: 'entrance',
      seek: 1,
      stageX: at(0).stageX,
      camera: at(0).camera,
    });
    expect(at(0)).toMatchObject({ clip: 'turn', seek: 0 });
    expect(at(0.24)).toMatchObject({
      clip: 'dance',
      seek: expect.closeTo(0, 1),
    });
    expect(at(0.55)).toMatchObject({
      clip: 'dance',
      seek: expect.closeTo(0.42, 2),
    });
    expect(at(1)).toMatchObject({ clip: 'dance', seek: 1 });
  },
);

test('plays shallow in-flow arrival and closing gestures', () => {
  expect(storyTimeline('compact', 'arrival', 0)).toMatchObject({
    clip: 'walk',
    seek: 0.8,
  });
  expect(storyTimeline('compact', 'arrival', 1)).toMatchObject({
    stageX: 0,
    seek: 1,
  });
  expect(
    storyPosition(storyRanges('closing', { ...measurements, top: 3100 }), 2800),
  ).toEqual({ beat: 'closing', progress: 1 });
});

test('lets a visitor reveal the whole phone portrait before scrubbing the dance', () => {
  const phone = { ...measurements, viewport: 844, top: 482, height: 441 };
  const ranges = storyRanges('hero', phone);
  expect(storyPosition(ranges, 100).beat).toBe('welcome');
  expect(storyPosition(ranges, 120).beat).toBe('dance');
  const [, dance] = ranges;
  expect(dance.end - dance.start).toBeGreaterThanOrEqual(0.42 * phone.viewport);
});

test.each(['wide', 'hero'] as const)(
  'still plays the entrance on a tall %s viewport that already shows the invitation',
  (slot) => {
    const ranges = storyRanges(slot, { ...measurements, viewport: 1440 });
    expect(storyPosition(ranges, 0).beat).toBe('welcome');
    expect(storyPosition(ranges, 30).beat).toBe('welcome');
  },
);

test('prefers visible artwork, even when its poster is not ready', () => {
  const hero = { slot: 'hero', near: true, visible: 0, ready: true };
  const arrival = { slot: 'arrival', near: true, visible: 0.5, ready: true };
  expect(selectMotionSlot([hero, arrival], 'hero')).toBe('arrival');
  expect(
    selectMotionSlot([hero, { ...arrival, ready: false }], 'hero'),
  ).toBeNull();
  expect(selectMotionSlot([hero, { ...arrival, visible: 0 }], 'arrival')).toBe(
    'arrival',
  );
  expect(selectMotionSlot([{ ...hero, near: false }], 'hero')).toBeNull();
});
