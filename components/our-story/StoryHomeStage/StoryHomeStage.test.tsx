import { expect, it } from 'vitest';
import {
  homeEnd,
  homeOffsets,
  homePose,
  homeShot,
} from '@/components/our-story/homeFilm';
import {
  homeChapter,
  homeOutgoingTurn,
} from '@/components/our-story/homeChapter';
import { proposalMemories } from '@/components/our-story/proposalChapter';

it('fits the silent picture and hinge inside the authored beats', () => {
  expect([...homeOffsets.values()]).toEqual([0, 3000, 6400, 11000]);
  expect(homeEnd).toBe(15300);
  const last = homeChapter.pages[0].beats[3].id;
  for (const [at, paper, angle] of [
    [13900, 0, 0],
    [14950, 1, 0],
    [15300, 1, 0],
    [15440, 1, 14],
    [15900, 1, 160],
    [homeEnd + homeOutgoingTurn.durationMs, 1, 180],
  ]) {
    expect(homePose(last, at - 11000, false)).toMatchObject({ paper, angle });
    expect(homePose(last, at - 11000, true).angle).toBe(0);
  }
});
it('cuts between settled poses at the full-read marks in reduced motion', () => {
  const [kitchen, rooms, pair, bed] = homeChapter.pages[0].beats;
  expect(homePose(kitchen.id, 1269, true).paper).toBe(1);
  expect(homePose(kitchen.id, 1270, true).paper).toBe(0);
  expect(homeShot(rooms.id, 1299, true)).toBe('door');
  expect(homeShot(rooms.id, 1300, true)).toBe('blue');
  expect(homePose(pair.id, 2139, true).line).toBe(0);
  expect(homePose(pair.id, 2140, true).line).toBe(1);
  expect(homePose(bed.id, 2259, true).line).toBe(1);
  expect(homePose(bed.id, 2260, true).line).toBe(0);
  expect(homePose(bed.id, 3949, true).paper).toBe(0);
  expect(homePose(bed.id, 3950, true).paper).toBe(1);
  const [portal] = proposalMemories.keys();
  expect(homePose(portal, 2139, true).paper).toBe(1);
  expect(homePose(portal, 2140, true).paper).toBe(0);
});
