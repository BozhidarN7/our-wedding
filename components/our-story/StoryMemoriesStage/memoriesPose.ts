// Centers in the picture field, scale relative to a contained print.
// Compact pairings travel diagonally so both faces can remain in frame.
type Mark = [x: number, y: number, scale: number, roll: number];
type Path = { from: Mark; to: Mark; duration: number; compact?: [Mark, Mark] };
const center: Mark = [50, 50, 1, 0];
const moves: Record<string, Path> = {
  'a01-portrait': {
    from: [50, 51, 0.68, 0],
    to: [47, 50, 0.96, -1],
    duration: 1600,
  },
  'a01-cake': {
    from: [53, 54, 0.68, 0],
    to: [61, 49, 0.97, 1],
    duration: 1080,
    compact: [
      [58, 66, 0.46, 0],
      [60, 64, 0.78, 1],
    ],
  },
  'a03-june-birthday': {
    from: [45, 49, 0.88, -1],
    to: center,
    duration: 720,
  },
  'a02-cake': { from: [43, 54, 0.72, -2], to: center, duration: 1020 },
  'a02-birthday-close': { from: [50, 50, 0.97, 0], to: center, duration: 1400 },
  'a02-birthday-portrait': {
    from: [54, 48, 0.85, 1],
    to: center,
    duration: 1150,
  },
  'a03-fruit-basket': {
    from: [48, 61, 0.87, -2],
    to: [50, 50, 0.96, 0],
    duration: 1200,
  },
  'a03-surprise-gifts': { from: [50, 54, 0.94, 0], to: center, duration: 1000 },
  'a03-candles': { from: [50, 48, 0.98, 0], to: center, duration: 650 },
  'a03-fruit-plate': { from: center, to: center, duration: 0 },
  'a03-small-tree': {
    from: [50, 50, 1, 0],
    to: [50, 50, 0.94, 0],
    duration: 1600,
  },
  'a01-christmas-gifts': {
    from: [50, 50, 1.04, 0],
    to: [50, 50, 0.94, 0],
    duration: 1450,
  },
  'a01-first-new-year': {
    from: [73, 51, 0.77, 2],
    to: [62, 50, 1, 1],
    duration: 1300,
    compact: [
      [65, 57, 0.67, 2],
      [62, 54, 0.89, 1],
    ],
  },
  'a03-new-year': { from: center, to: center, duration: 0 },
};
const retreat: Record<string, [Mark, Mark]> = {
  'a01-portrait': [
    [35, 46, 0.78, -4],
    [30, 25, 0.56, -4],
  ],
  'a01-cake': [
    [76, 39, 0.63, 4],
    [77, 26, 0.55, 4],
  ],
  'a03-june-birthday': [
    [69, 43, 0.74, 2],
    [68, 32, 0.62, 2],
  ],
  'a02-cake': [
    [29, 46, 0.85, -2],
    [39, 41, 0.86, -2],
  ],
  'a02-birthday-close': [
    [42, 46, 0.82, -1],
    [40, 39, 0.82, -1],
  ],
  'a02-birthday-portrait': [
    [57, 32, 0.76, 3],
    [57, 27, 0.73, 3],
  ],
  'a03-fruit-basket': [
    [48, 53, 0.94, -1],
    [48, 53, 0.94, -1],
  ],
  'a03-fruit-plate': [center, center],
  'a03-small-tree': [
    [22, 39, 0.74, -4],
    [36, 33, 0.6, -4],
  ],
  'a01-christmas-gifts': [
    [35, 52, 0.56, -2],
    [33, 29, 0.61, -3],
  ],
  'a01-first-new-year': [
    [32, 47, 0.82, -3],
    [23, 40, 0.7, -3],
  ],
};
export function ease(ms: number, a: number, b: number) {
  const p = Math.min(1, Math.max(0, (ms - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
export function memoryPose(
  id: string,
  hero: string,
  ms: number,
  compact: boolean,
  still: boolean,
) {
  const path = moves[id];
  const [from, to] =
    compact && path?.compact
      ? path.compact
      : [path?.from ?? center, path?.to ?? center];
  const lead = id === hero;
  const paired = hero === 'a01-cake' || hero === 'a01-first-new-year';
  const mirror = hero === 'a03-new-year';
  const duration = mirror ? 810 : paired ? 1080 : 760;
  const distant = mirror && id === 'a01-christmas-gifts';
  const start = distant ? retreat[id][compact ? 1 : 0] : lead ? from : to;
  const end: Mark = distant
    ? [start[0] - 7, start[1] - 3, start[2] * 0.85, -5]
    : lead
      ? to
      : (retreat[id]?.[compact ? 1 : 0] ?? center);
  const t = lead
    ? path?.duration
      ? ease(ms, 0, path.duration)
      : 1
    : ease(ms, 0, duration);
  const [x, y, scale, angle] = still
    ? center
    : start.map((v, i) => v + (end[i] - v) * t);
  // The room-to-table cut stays on the same aperture.
  const instant =
    still || hero === 'a03-fruit-plate' || hero === 'a01-christmas-gifts';
  const reveal = instant
    ? 1
    : ease(
        ms,
        0,
        hero === 'a01-portrait' ? 300 : mirror ? 510 : paired ? 690 : 490,
      );
  const opacity = distant
    ? 0.78 * (1 - ease(ms, 0, 580))
    : lead
      ? reveal
      : paired
        ? 1 - 0.22 * t
        : 1 - ease(ms, 180, duration);
  return { x, y, scale, angle, opacity, depth: distant ? 1 : lead ? 0 : t };
}
