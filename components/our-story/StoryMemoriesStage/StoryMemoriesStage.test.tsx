import { expect, it } from 'vitest';
import { memoryPose } from './memoriesPose';

it.each([false, true])(
  'keeps the outgoing print at its last camera position (compact %s)',
  (compact) => {
    for (const [id, next, duration] of [
      ['a01-portrait', 'a01-cake', 1600],
      ['a01-cake', 'a02-cake', 2700],
      ['a03-small-tree', 'a01-christmas-gifts', 1600],
      ['a01-christmas-gifts', 'a01-first-new-year', 1500],
      ['a01-first-new-year', 'a03-new-year', 1300],
    ] as const) {
      expect(memoryPose(id, next, 0, compact, false)).toEqual(
        memoryPose(id, id, duration, compact, false),
      );
    }
    const gifts = 'a01-christmas-gifts';
    expect(memoryPose(gifts, 'a03-new-year', 0, compact, false)).toEqual(
      memoryPose(gifts, 'a01-first-new-year', 1300, compact, false),
    );
  },
);

it('clears both supports before projecting the still mirror onto paper', () => {
  const mirror = 'a03-new-year';
  for (const id of ['a01-christmas-gifts', 'a01-first-new-year']) {
    expect(memoryPose(id, mirror, 900, false, false).opacity).toBe(0);
  }
  expect(memoryPose(mirror, mirror, 900, false, false)).toEqual({
    x: 50,
    y: 50,
    angle: 0,
    depth: 0,
    scale: 1,
    opacity: 1,
  });
});
