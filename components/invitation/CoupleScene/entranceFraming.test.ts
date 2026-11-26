import { expect, test } from 'vitest';
import { entranceFrame, entranceFraming } from './entranceFraming';

const strideDuration = (1000 * 20) / 24;

test.each([
  [-1.02, 1.02],
  [-3.54, 1.8],
  [-5.1, 2.6],
])(
  'the full canvas edges at %s and %s frame both actors offscreen',
  (left, right) => {
    const { center, start } = entranceFraming(left, right, 0, strideDuration);
    const { clipTime, groomOffset } = entranceFrame(
      start,
      strideDuration,
      center,
      0,
    );
    const groomX =
      -1.95 + groomOffset + 0.58 * ((clipTime * 1000) / strideDuration - 1);

    expect(groomX + 0.46).toBeLessThan(center + left);
    expect(1.003).toBeGreaterThan(center + right);
  },
);

test('repeated strides join the original approach and settle to the portrait', () => {
  const before = entranceFrame(-strideDuration - 0.001, strideDuration, -1, 0);
  const after = entranceFrame(-strideDuration + 0.001, strideDuration, -1, 0);
  expect(before.groomOffset + 0.58).toBeCloseTo(after.groomOffset);
  expect(before.clipTime).toBeCloseTo(strideDuration / 1000);
  expect(after.clipTime).toBeCloseTo(0);
  expect(entranceFrame(0, strideDuration, -1, 0).clipTime).toBeCloseTo(
    strideDuration / 1000,
  );
  expect(entranceFrame(4000, strideDuration, -1, 1).center).toBeCloseTo(0);
});
