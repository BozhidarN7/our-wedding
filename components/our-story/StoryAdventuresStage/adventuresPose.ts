import {
  type AdventureShot,
  adventuresFilmShots,
  dissolveDuration,
} from '@/components/our-story/adventuresFilm';

type Frame = readonly [x: number, y: number, width: number, height: number];
// Paired apertures for wide and upright stages, in photographic order.
const layouts: Record<string, readonly [Frame, Frame][]> = {
  coast: [
    [
      [44, 49, 82, 96],
      [50, 37, 97, 65],
    ],
    [
      [76, 66, 26, 64],
      [71, 74, 43, 47],
    ],
  ],
  dawn: [
    [
      [24, 47, 37, 88],
      [24, 27, 45, 46],
    ],
    [
      [69, 50, 53, 98],
      [70, 55, 57, 65],
    ],
    [
      [31, 74, 46, 49],
      [35, 80, 65, 37],
    ],
  ],
  hike: [
    [
      [19, 41, 33, 78],
      [24, 27, 46, 48],
    ],
    [
      [50, 55, 65, 82],
      [50, 49, 98, 43],
    ],
    [
      [83, 58, 31, 81],
      [74, 77, 46, 45],
    ],
  ],
  lake: [
    [
      [27, 49, 43, 92],
      [34, 30, 63, 57],
    ],
    [
      [68, 54, 60, 89],
      [53, 73, 93, 51],
    ],
  ],
  play: [
    [
      [21, 44, 37, 85],
      [30, 27, 56, 52],
    ],
    [
      [80, 44, 36, 85],
      [70, 43, 57, 54],
    ],
    [
      [50, 57, 44, 85],
      [40, 73, 64, 52],
    ],
  ],
  snow: [
    [
      [22, 57, 38, 78],
      [27, 24, 49, 46],
    ],
    [
      [79, 49, 38, 88],
      [76, 31, 46, 48],
    ],
    [
      [49, 47, 43, 94],
      [48, 72, 65, 56],
    ],
  ],
};
const full: Frame = [50, 50, 98, 98];
export function frames(
  layer: AdventureShot,
  inspecting: boolean,
): readonly [Frame, Frame] {
  const { group } = layer;
  if (!inspecting && layouts[group])
    return layouts[group][
      adventuresFilmShots.filter((s) => s.group === group).indexOf(layer)
    ];
  return [full, full];
}
function ramp(at: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (at - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
const windows = {
  trail: [1300, 1900, 4500, 5000],
  summer: [5150, 5600, 13400, 14200],
  heart: [17700, 18100, 19800, 20300],
  mountain: [32500, 33100, 37800, 38500],
  snowPlay: [47000, 47400, 50300, 50800],
  winter: [55900, 56300, 58100, 58400],
};
export function captionOpacity(
  at: number,
  shot: AdventureShot,
  still: boolean,
) {
  if (!shot.cue) return 0;
  const [a, b, c, d] = windows[shot.cue];
  return still ? 1 : ramp(at, a, b) * (1 - ramp(at, c, d));
}
export function pose(
  at: number,
  layer: AdventureShot,
  still: boolean,
  current = layer,
) {
  const { startMs: start, endMs: end, group, assetId } = layer;
  const progress = ramp(at, start, end);
  let x = 0,
    y = 0,
    scale = 1,
    opacity = 1,
    zoom = 1,
    angle = 0;
  if (!still) {
    if (group === 'peaks') {
      const ridge = assetId === 'a04-vihren-ridges';
      const arriving =
        assetId === 'a03-musala-summit'
          ? 1
          : ramp(at, start - 580, start + 550);
      const leaving = ridge ? 0 : ramp(at, end - 580, end + 550);
      const distance = 1 - arriving - leaving;
      const depth = Math.abs(distance);
      x = distance * (ridge ? 43 : 48);
      y =
        depth * (assetId === 'a03-kutra' || assetId === 'a04-bezbog' ? -12 : 9);
      scale = 1 - depth * (ridge ? 0.13 : 0.32);
      opacity = 1 - ramp(depth, 0.68, 1);
      zoom = ridge ? 1.055 - 0.055 * progress : 1 + 0.035 * progress;
    } else if (layouts[group]) {
      const first =
        adventuresFilmShots[adventuresFilmShots.indexOf(layer) - 1]?.group !==
        group;
      const entrance = first ? 1 : ramp(at, start, start + 520);
      const settled =
        adventuresFilmShots[adventuresFilmShots.indexOf(layer) + 1]?.group ===
        group
          ? ramp(at, end - 200, end + 450)
          : 0;
      opacity = entrance;
      scale = 0.92 + 0.08 * entrance - 0.09 * settled;
      y = (1 - entrance) * 6;
      if (group === 'play' || group === 'snow' || assetId === 'a03-sea-fridge')
        angle =
          (assetId === 'a03-snowball' || assetId === 'a04-snowman-2025'
            ? -1
            : 1) *
          (1.6 + 4 * (1 - entrance));
    } else if (group === 'trail' || group === 'return') {
      zoom = 1 + 0.055 * ramp(at, start + (group === 'trail' ? 1300 : 0), end);
    } else if (group === 'lamp') {
      zoom = 1 + 0.045 * (1 - ramp(at, start, end - 1500));
    } else if (group === 'rila' || group === 'sand')
      zoom = 1 + 0.045 * (1 - progress);
  }
  const duration = dissolveDuration(current);
  if (duration && !still) {
    const mix = ramp(at, current.startMs, current.startMs + duration);
    opacity *= layer.group === current.group ? mix : 1 - mix;
  }
  return { x, y, scale, opacity, zoom, angle };
}
