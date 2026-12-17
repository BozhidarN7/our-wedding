import { proposalMemories } from './proposalChapter';

export type FilmRow = {
  direction: 'right' | 'left';
  entranceMs: number;
  travelFrames: number;
  initialSpeed: number;
  photos: readonly string[];
};

// Listed in order of entry. The final frames clear the edge as the field dims.
export const proposalRows: readonly FilmRow[] = [
  {
    direction: 'right',
    entranceMs: 2400,
    travelFrames: 19.8,
    initialSpeed: 0.49,
    photos: [
      'a02-birthday-close',
      'a03-devin-ridge',
      'a01-christmas-gifts',
      'a03-prom-fountain',
      'a03-devin-tree',
      'a03-sea-fridge',
      'a04-august-sunrise',
      'a03-june-birthday',
      'a04-vihren-ridges',
      'a03-snow-at-night',
      'a05-kitchen-before',
      'a04-snowman-2024',
      'a04-polezhan',
      'a05-blue-room',
      'a04-corfu',
      'a04-milan',
      'a04-snowman-2026',
      'a04-bled',
    ],
  },
  {
    direction: 'left',
    entranceMs: 3700,
    travelFrames: 19.5,
    initialSpeed: 0.38,
    photos: [
      'a03-fruit-basket',
      'a03-devin-kiss',
      'a03-small-tree',
      'a03-prom-rail',
      'a03-devin-valley',
      'a03-school-mirror',
      'a04-sea-heart',
      'a03-snowball',
      'a04-bezbog',
      'a05-bedroom-ready',
      'a04-sea-reflection',
      'a04-cherni-vrah',
      'a04-plitvice',
      'a04-snowman-2025',
      'a05-kitchen-after',
      'a04-zagreb',
      'a04-zadar-sunset',
    ],
  },
  {
    direction: 'right',
    entranceMs: 4700,
    travelFrames: 19.25,
    initialSpeed: 0.62,
    photos: [
      'a02-cake',
      'a03-devin-trail',
      'a03-school-evergreen',
      'a03-devin-lookout',
      'a03-prom-hands',
      'a03-devin-gorge',
      'a03-february-snow',
      'a03-zabcheto',
      'a04-sea-surf',
      'a03-rock-ledge',
      'a03-snow-by-day',
      'a04-vihren-summit',
      'a04-clouds',
      'a04-haramiyata',
      'a04-ray-hut',
      'a05-bedroom-before',
      'a04-sandanski',
      'a04-como',
    ],
  },
];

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
