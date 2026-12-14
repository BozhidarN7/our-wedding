import { expect, it } from 'vitest';
import { sampleLight } from './lighting';

it('reconstructs the candlelight dissolve directly at the playhead', () => {
  const cue = sampleLight('c01', 17.05, false)!;
  expect(cue.base.at).toBe(6.5);
  expect(cue.incoming.at).toBe(17.6);
  expect(cue.mix).toBeCloseTo(0.5);
  expect(sampleLight('c01', 17.6, false)?.base).toBe(cue.incoming);
  expect(sampleLight('c01', 17.05, false)).toEqual(cue);
});

it('holds the grade through the May glasses match and the Rila hard cut', () => {
  expect(sampleLight('c02', 11.35, false)?.base).toBe(
    sampleLight('c02', 9, false)?.base,
  );
  expect(sampleLight('c03', 34.3, false)?.base).toBe(
    sampleLight('c03', 31.1, false)?.base,
  );
});

it('holds a static grade until the authored mark in reduced motion', () => {
  const still = sampleLight('c01', 17.05, true)!;
  expect(still).toMatchObject({ mix: 0, drift: 0 });
  expect(still.incoming).toBe(still.base);
  expect(sampleLight('c01', 17.6, true)?.base.at).toBe(17.6);
});

it('carries the late winter paper light into the flight opener', () => {
  const { key, spill, shadow, source, spread } = sampleLight(
    'c03',
    59.9,
    false,
  )!.base;
  expect(sampleLight('c04', 0, false)?.base).toMatchObject({
    key,
    spill,
    shadow,
    source,
    spread,
  });
});
