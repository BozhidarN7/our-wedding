import { expect, test } from 'vitest';
import {
  advanceEntrance,
  entranceDuration,
  storyPosition,
  storyRanges,
  storyTimeline,
} from './storyTimeline';

const measurements = {
  viewport: 800,
  maxScroll: 4200,
  openingBottom: 1050,
  invitation: 1130,
};

test.each(['wide', 'compact'] as const)(
  'keeps the countdown moving and each dance figure fills its scroll range (%s)',
  (slot) => {
    const ranges = storyRanges(slot, measurements);
    const at = (scroll: number) => {
      const { beat, progress } = storyPosition(ranges, scroll);
      return storyTimeline(slot, beat, progress);
    };
    const [welcome, turn, ...rest] = ranges;
    const dances = rest.slice(0, -1);
    expect(ranges.slice(1).map(({ start }) => start)).toEqual(
      ranges.slice(0, -1).map(({ end }) => end),
    );
    expect(at(0)).toMatchObject({ clip: 'entrance', seek: 1 });
    expect(at(welcome.end)).toMatchObject({ clip: 'turn', seek: 0 });
    expect(at(turn.end)).toMatchObject({ clip: 'dance', seek: 0 });
    for (const { beat, start, end } of dances) {
      const length = end - start;
      const limit = beat === 'dance' ? 0.8 : 1;
      expect(at(start + length * 0.25)).toMatchObject({
        clip: beat,
        seek: expect.closeTo(0.25 * limit),
      });
      expect(at(start + length * 0.75)).toMatchObject({
        clip: beat,
        seek: expect.closeTo(0.75 * limit),
      });
    }
    expect(at(measurements.invitation + 50)).not.toEqual(
      at(measurements.invitation),
    );
  },
);

test.each(['wide', 'compact'] as const)(
  'stages the spin and cross-body pass once each in the middle, between waltz figures (%s)',
  (slot) => {
    const ranges = storyRanges(slot, measurements);
    const figures = ranges.filter(
      ({ beat }) => beat === 'underarm-spin' || beat === 'cross-body',
    );
    expect(figures.map(({ beat }) => beat)).toEqual([
      'underarm-spin',
      'cross-body',
    ]);
    for (const figure of figures) {
      const index = ranges.indexOf(figure);
      expect(figure.start).toBeGreaterThan(measurements.maxScroll * 0.25);
      expect(figure.end).toBeLessThan(measurements.maxScroll * 0.84);
      expect(ranges[index - 1].beat).toBe('dance');
      expect(ranges[index + 1].beat).toBe('dance');
      expect(storyPosition(ranges, figure.start)).toEqual({
        beat: figure.beat,
        progress: 0,
      });
    }
  },
);

test.each(['wide', 'compact'] as const)(
  'scrubs into the dip and only reaches the full pose at page bottom (%s)',
  (slot) => {
    const { maxScroll } = measurements;
    const ranges = storyRanges(slot, measurements);
    const at = (scroll: number) => {
      const { beat, progress } = storyPosition(ranges, scroll);
      return storyTimeline(slot, beat, progress);
    };
    const { start, end } = ranges.at(-1)!;
    expect(end).toBe(maxScroll);
    const positions = [0, 850, 2500, start - 1, start, (start + end) / 2, end];
    expect(positions.map(at)).toEqual(
      [...positions].reverse().map(at).reverse(),
    );
    expect(at(start - 1).clip).toBe('dance');
    expect(at(start)).toMatchObject({ clip: 'dip', seek: 0 });
    expect(at((start + end) / 2)).toMatchObject({ clip: 'dip', seek: 0.5 });
    expect(at(end - 1).seek).toBeLessThan(1);
    expect(at(end)).toMatchObject({ clip: 'dip', seek: 1 });
    expect(at(start).camera).toEqual(at(start - 1).camera);
    expect(at(end).camera.height).toBeLessThan(at(start).camera.height);
  },
);

test('the once-per-visit entrance holds after playback or a jump to later choreography', () => {
  const started = advanceEntrance(0, 'entrance', 800);
  expect(advanceEntrance(started, 'entrance')).toBe(800);
  expect(advanceEntrance(started, 'entrance', entranceDuration)).toBe(
    entranceDuration,
  );
  for (const clip of [
    'turn',
    'dance',
    'underarm-spin',
    'cross-body',
    'dip',
  ] as const) {
    const skipped = advanceEntrance(started, clip);
    expect(skipped).toBe(entranceDuration);
    expect(advanceEntrance(skipped, 'entrance')).toBe(entranceDuration);
  }
});

test('keeps the short phone in the welcome beat through the opening reveal', () => {
  const phone = {
    ...measurements,
    viewport: 568,
    openingBottom: 805,
    invitation: 829,
  };
  const ranges = storyRanges('compact', phone);
  const fullyRevealed = phone.openingBottom - phone.viewport;
  const turnStart = ranges[0].end;
  expect(turnStart).toBeGreaterThan(fullyRevealed);
  expect(turnStart).toBeLessThan(fullyRevealed + 0.15 * phone.viewport);
  expect(storyPosition(ranges, fullyRevealed).beat).toBe('welcome');
  expect(storyPosition(ranges, turnStart)).toEqual({
    beat: 'turn',
    progress: 0,
  });
});

test('keeps the welcome on a tall phone even with the letter peeking into view', () => {
  const ranges = storyRanges('compact', {
    ...measurements,
    viewport: 1024,
    openingBottom: 879,
    invitation: 903,
  });
  expect(storyPosition(ranges, 0).beat).toBe('welcome');
  expect(storyPosition(ranges, 80).beat).toBe('welcome');
  expect(storyPosition(ranges, 130).beat).toBe('turn');
});

test('preserves the desktop welcome thresholds', () => {
  expect(storyRanges('wide', measurements)[0].end).toBe(426);
  const ranges = storyRanges('wide', { ...measurements, viewport: 1440 });
  expect(ranges[0].end).toBe(0.08 * 1440);
  expect(storyPosition(ranges, 30).beat).toBe('welcome');
});

test('a compact deep link seeks the current pose and consumes the entrance on return', () => {
  const ranges = storyRanges('compact', measurements);
  const { beat, progress } = storyPosition(ranges, 2400);
  const current = storyTimeline('compact', beat, progress);
  expect(current.clip).not.toBe('entrance');
  expect(current.seek).toBeGreaterThan(0);

  const skipped = advanceEntrance(0, current.clip);
  const welcome = storyPosition(ranges, 0);
  const { clip } = storyTimeline('compact', welcome.beat, welcome.progress);
  expect(clip).toBe('entrance');
  expect(advanceEntrance(skipped, clip)).toBe(entranceDuration);
});
