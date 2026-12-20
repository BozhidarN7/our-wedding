import { proposalMemories } from './proposalChapter';

export type FilmRow = {
  direction: 'right' | 'left';
  entranceMs: number;
  travelFrames: number;
  initialSpeed: number;
  photos: readonly string[];
};

export { proposalRows } from './proposalFilmRows.mjs';

const shots = [...proposalMemories.values()];
const brakeMs = shots
  .filter((shot) => shot.phase !== 'convergence')
  .reduce((sum, shot) => sum + shot.durationMs, 0);
const stopMs =
  shots.slice(0, -1).reduce((sum, shot) => sum + shot.durationMs, 0) + 350;

export function filmPosition(ms: number, row: FilmRow) {
  // Integrate a linear speed ramp, then coast to zero at the last print's fade.
  // Normalizing the distance keeps each reel finite, even on a narrow phone.
  const build = brakeMs - row.entranceMs;
  const coast = stopMs - brakeMs;
  const t = Math.max(0, Math.min(1, (ms - row.entranceMs) / build));
  const u = Math.max(0, Math.min(1, (ms - brakeMs) / coast));
  const initial = row.initialSpeed;
  const distance =
    build * (initial * t + ((1 - initial) * t * t) / 2) +
    coast * (u - 0.5 * u * u);
  return {
    frames:
      (row.travelFrames * distance) /
      (((1 + initial) * build) / 2 + 0.5 * coast),
    opacity: 1 - u * u * (3 - 2 * u),
  };
}
