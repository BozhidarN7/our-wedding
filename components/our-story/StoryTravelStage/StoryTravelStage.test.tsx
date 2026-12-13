import { describe, expect, it } from 'vitest';
import {
  projectTravelFilm,
  readable,
  travelCues,
  travelPose,
  travelShots,
} from '@/components/our-story/travelFilm';
import { compileTimeline } from '@/components/our-story/timeline';
import {
  travelAssets,
  travelChapter,
} from '@/components/our-story/travelChapter';

describe('travel film', () => {
  it('projects one inspection stop per print without retiming the manual album', () => {
    const film = projectTravelFilm({
      id: 'travel',
      title: travelChapter.title,
      assets: travelAssets,
      chapters: [travelChapter],
    });
    const timeline = compileTimeline(film);
    expect(timeline.photoPositions.map((p) => p.positionMs)).toEqual([
      0, 2200, 6200, 7400, 8750, 10150, 11550, 13500, 15750, 17900, 19200,
      20350, 21800, 23050, 24400, 27000, 28150, 29500, 30850,
    ]);
    expect(new Set(timeline.photoPositions.map((p) => p.assetId)).size).toBe(
      19,
    );
    expect(travelShots.at(-1)?.endMs).toBe(35700);
    expect(travelChapter.pages[0].beats[0].durationMs).toBe(2300);
  });
  it('clears the caption lane through Como and the last second of Venice', () => {
    expect(travelCues).toHaveLength(9);
    for (const [from, to] of travelCues) {
      expect(readable(from - 60, from, to, false)).toBeCloseTo(0.5);
      expect(readable(from - 60, from, to, true)).toBe(0);
      expect(readable(from, from, to, true)).toBe(1);
      for (const at of [24400, 25600, 26999, 32970, 34000])
        expect(readable(at, from, to, false)).toBe(0);
    }
  });
  it.each([
    ['c03.winter.more-snowmen', 2700, 3450, 3700, 600],
    ['c04.venice', 3150, 4500, 4850, 800],
  ] as const)(
    'settles %s before the turn',
    (id, start, end, turn, duration) => {
      expect(travelPose(id, start, false).paper).toBe(0);
      expect(travelPose(id, (start + end) / 2, false).paper).toBeCloseTo(0.5);
      expect(travelPose(id, end - 1, true).paper).toBe(0);
      expect(travelPose(id, end, true).paper).toBe(1);
      for (const fraction of [0.25, 0.5, 0.9]) {
        const at = turn + fraction * duration;
        expect(travelPose(id, at, true).angle).toBe(0);
        expect(travelPose(id, at, false).angle).toBeGreaterThan(0);
        expect(travelPose(id, at, false).angle).toBeLessThan(180);
      }
    },
  );
});
