import { expect, it } from 'vitest';
import {
  compileStoryAudioCueSheet,
  decideStoryAudioCorrection,
  resolveStoryAudioPosition,
} from './storyAudioCueSheet';
import { chapterOneFixture } from './storyFixtures';
import { compileTimeline } from './timeline';

const opening = compileTimeline(chapterOneFixture);

it('keeps the opening silent through the portrait and starts the score on the cake', () => {
  const score = compileStoryAudioCueSheet(opening);

  expect(resolveStoryAudioPosition(score, 0)).toBeNull();
  expect(resolveStoryAudioPosition(score, 31_499)).toBeNull();
  expect(resolveStoryAudioPosition(score, 31_500)).toMatchObject({
    timeSeconds: 0,
    gain: 1,
  });
  expect(resolveStoryAudioPosition(score, 32_750)).toMatchObject({
    timeSeconds: 1.25,
    gain: 1,
  });
  expect(resolveStoryAudioPosition(score, 42_600)).toBeNull();
});

it('resolves authored offsets, replaces a fading score without overlap, and ignores a fade for another asset', () => {
  const score = compileStoryAudioCueSheet({
    ...opening,
    audioCues: [
      {
        positionMs: 1000,
        cue: {
          id: 'opening-score',
          assetId: 'score-a',
          action: 'start',
          offsetMs: 0,
          trackOffsetMs: 2000,
        },
      },
      {
        positionMs: 2000,
        cue: {
          id: 'first-fade',
          assetId: 'score-a',
          action: 'fade-out',
          offsetMs: 0,
          durationMs: 2000,
        },
      },
      {
        positionMs: 3000,
        cue: {
          id: 'replacement-score',
          assetId: 'score-b',
          action: 'start',
          offsetMs: 0,
          trackOffsetMs: 8000,
        },
      },
      {
        positionMs: 4000,
        cue: {
          id: 'stale-fade',
          assetId: 'score-a',
          action: 'fade-out',
          offsetMs: 0,
          durationMs: 500,
        },
      },
      {
        positionMs: 6000,
        cue: {
          id: 'closing-fade',
          assetId: 'score-b',
          action: 'fade-out',
          offsetMs: 0,
          durationMs: 2000,
        },
      },
    ],
  });

  expect(resolveStoryAudioPosition(score, 1000)).toMatchObject({
    timeSeconds: 2,
    gain: 1,
  });
  expect(resolveStoryAudioPosition(score, 2500)).toMatchObject({
    timeSeconds: 3.5,
    gain: 0.75,
  });
  expect(resolveStoryAudioPosition(score, 3000)).toMatchObject({
    timeSeconds: 8,
    gain: 1,
  });
  expect(resolveStoryAudioPosition(score, 5000)).toMatchObject({
    timeSeconds: 10,
    gain: 1,
  });
  expect(resolveStoryAudioPosition(score, 7000)).toMatchObject({
    timeSeconds: 12,
    gain: 0.5,
  });
  expect(resolveStoryAudioPosition(score, 8000)).toBeNull();
  expect(resolveStoryAudioPosition(score, 9000)).toBeNull();
});

it('does not let an orphaned fade create a score', () => {
  const score = compileStoryAudioCueSheet({
    ...opening,
    audioCues: [
      {
        positionMs: 1000,
        cue: {
          id: 'orphaned-fade',
          assetId: 'score-a',
          action: 'fade-out',
          offsetMs: 0,
          durationMs: 1000,
        },
      },
    ],
  });

  expect(resolveStoryAudioPosition(score, 1500)).toBeNull();
});

it.each([-0.079, 0, 0.079])('leaves tiny drift (%s s) uncorrected', (drift) => {
  expect(decideStoryAudioCorrection(drift, true)).toEqual({
    type: 'rate',
    rate: 1,
  });
});

it('nudges the rate in the right direction outside the deadband without seeking', () => {
  const ahead = decideStoryAudioCorrection(-0.39, true);
  const behind = decideStoryAudioCorrection(0.081, true);

  expect(ahead).toMatchObject({ type: 'rate' });
  if (ahead.type === 'rate') {
    expect(ahead.rate).toBeGreaterThanOrEqual(0.97);
    expect(ahead.rate).toBeLessThan(1);
  }
  expect(behind).toMatchObject({ type: 'rate' });
  if (behind.type === 'rate') {
    expect(behind.rate).toBeGreaterThan(1);
    expect(behind.rate).toBeLessThanOrEqual(1.03);
  }
});

it.each([-0.401, 0.401])(
  'hard seeks on either side of 400 ms for drift of %s s when allowed',
  (drift) => {
    expect(decideStoryAudioCorrection(drift, true)).toEqual({ type: 'seek' });
  },
);

it('caps the rate at three percent in either direction when a seek is not allowed', () => {
  expect(decideStoryAudioCorrection(-10, false)).toEqual({
    type: 'rate',
    rate: 0.97,
  });
  expect(decideStoryAudioCorrection(10, false)).toEqual({
    type: 'rate',
    rate: 1.03,
  });
});
