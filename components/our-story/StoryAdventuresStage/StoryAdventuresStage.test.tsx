import { expect, it } from 'vitest';
import { captionOpacity, pose } from './adventuresPose';
import {
  layersFor,
  reflections,
  adventuresFilmShots as shots,
} from '@/components/our-story/adventuresFilm';
import { adventuresChapter } from '@/components/our-story/adventuresChapter';

it('keeps the complete manual archive and reprises only the trail', () => {
  const archive = adventuresChapter.pages[0].beats.flatMap(
    (b) => b.composition.prints?.map((p) => p.assetId) ?? [],
  );
  expect(archive[0]).toBe('a03-musala-hands');
  expect(new Set(shots.map((s) => s.assetId))).toEqual(new Set(archive));
  expect(shots).toHaveLength(33);
  expect(shots.filter((s) => s.assetId === archive[0])).toHaveLength(2);
});
it('travels left with both summit prints visible and rests on the ridge', () => {
  const peaks = shots.filter((s) => s.group === 'peaks');
  for (const [i, shot] of peaks.entries()) {
    if (!i) continue;
    const before = pose(shot.startMs, peaks[i - 1], false);
    const after = pose(shot.startMs, shot, false);
    expect(before.x).toBeLessThan(0);
    expect(after.x).toBeGreaterThan(0);
    expect(Math.min(before.opacity, after.opacity)).toBeGreaterThan(0.9);
  }
  const ridge = peaks.at(-1)!;
  expect(pose(35000, ridge, false).x).toBe(0);
  expect(captionOpacity(35000, ridge, false)).toBe(1);
});
it('settles every reduced motion shot and keeps the primary visible', () => {
  for (const shot of shots) {
    expect(layersFor(shot, true)).toEqual([shot]);
    expect(pose(shot.startMs, shot, true)).toEqual({
      x: 0,
      y: 0,
      scale: 1,
      angle: 0,
      zoom: 1,
      opacity: 1,
    });
    expect(pose((shot.startMs + shot.endMs) / 2, shot, false).opacity).toBe(1);
  }
});

it('dissolves from raised hands to snow without advancing a second clock', () => {
  const snow = shots.find((s) => s.group === 'play')!;
  const layers = layersFor(snow, false);
  expect(layers.map((s) => s.assetId)).toContain('a04-lakes-together');
  expect(pose(47270, snow, false, snow).opacity).toBe(0.5);
  expect(pose(47270, layers[0], false, snow).opacity).toBe(0.5);
  expect(pose(47700, layers[0], false, snow).opacity).toBe(0);
});

it('shows the revised sea and snow captions during their film sequences', () => {
  const sea = shots.find((shot) => shot.assetId === 'a03-beach')!;
  const snow = shots.find((shot) => shot.assetId === 'a03-snowball')!;
  expect(reflections[sea.cue!]).toBe('Първото ни море заедно.');
  expect(reflections[snow.cue!]).toBe('Забавления в снега.');
  expect(captionOpacity(6000, sea, false)).toBe(1);
  expect(captionOpacity(48500, snow, false)).toBe(1);
  expect(captionOpacity(50800, snow, false)).toBe(0);
});
