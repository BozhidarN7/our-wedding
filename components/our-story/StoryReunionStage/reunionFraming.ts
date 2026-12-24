// Seconds, horizontal travel in field heights, vertical center, fraction of
// the contained print, opacity and optional camera magnification.
type Mark = [
  at: number,
  x: number,
  y: number,
  size: number,
  opacity?: number,
  zoom?: number,
];
type Track = readonly Mark[];
const paths: Record<string, Track> = {
  'a02-snow': [
    [0, 0, 0.5, 1],
    [1.28, 0, 0.5, 1],
    [2, 0, 0.5, 0.82],
    [3.65, 0, 0.5, 0.91],
    [5.65, 0, 0.5, 1],
    [7, 0, 0.5, 1],
    [7.95, 0, 0.46, 0.74, 0],
  ],
  'a02-hearts': [
    [7, 0, 0.53, 0.58, 0],
    [7.85, 0, 0.44, 0.95],
    [9.35, 0, 0.44, 1, 1, 1.065],
    [10, -0.27, 0.39, 0.7, 0, 1.065],
  ],
  'a02-pizza': [
    [9.35, 0.12, 0.48, 0.72, 0],
    [10, 0, 0.44, 1],
    [11, 0, 0.44, 1],
    [11.95, -0.32, 0.42, 0.67, 0],
  ],
  'a02-forehead': [
    [11, 0.29, 0.45, 0.68, 0],
    [12.15, 0, 0.44, 1],
    [14, 0, 0.44, 1],
    [14.78, 0, 0.34, 0.82, 0],
  ],
  'a02-prom': [
    [14, 0, 0.56, 0.82, 0],
    [14.85, 0, 0.44, 0.97],
    [16.4, 0, 0.44, 1],
    [17.78, -0.32, 0.44, 0.94],
    [19, -0.32, 0.44, 0.94],
    [20, -0.18, 0.44, 0.66, 0],
  ],
  'a03-prom-fountain': [
    [16.4, 0.76, 0.44, 0.94, 0],
    [17.78, 0.245, 0.44, 0.94],
    [19, 0.245, 0.44, 0.94],
    [20, 0.18, 0.44, 0.66, 0],
  ],
  'a03-prom-mirror': [
    [19, 0, 0.44, 0.62, 0],
    [20, 0, 0.44, 1],
    [21, 0, 0.44, 1],
    [21.8, -0.25, 0.5, 0.75, 0],
  ],
  'a03-prom-rail': [
    [21, 0.26, 0.5, 0.8, 0],
    [21.8, 0, 0.5, 1],
    [22.8, 0, 0.5, 1],
    [23.48, 0, 0.5, 0.9, 0],
  ],
  'a03-prom-portrait': [
    [22.8, 0, 0.5, 0.92, 0],
    [23.48, 0, 0.5, 1],
    [25, 0, 0.5, 1],
    [25.85, 0, 0.5, 0.72, 0],
  ],
  'a03-prom-hands': [
    [25, 0, 0.5, 0.78, 0],
    [25.85, 0, 0.5, 1],
    [28, 0, 0.5, 1],
    [28.68, 0, 0.43, 0.84, 0],
  ],
  'a03-school-mirror': [
    [28, 0, 0.56, 0.8, 0],
    [28.68, 0, 0.44, 1],
    [29.6, 0, 0.44, 1],
    [30.3, -0.24, 0.44, 0.8, 0],
  ],
  'a03-school-evergreen': [
    [29.6, 0.24, 0.44, 0.8, 0],
    [30.3, 0, 0.44, 1],
    [31.2, 0, 0.44, 1],
    [31.95, 0, 0.44, 0.86, 0],
  ],
  'a03-diploma': [
    [31.2, 0, 0.44, 0.86, 0],
    [31.95, 0, 0.44, 1],
    [32.35, 0, 0.44, 1],
    [34.25, 0, 0.44, 1, 1, 1.18],
  ],
  'a05-graduation': [
    [34.35, 0, 0.44, 1, 1, 1.18],
    [36.3, 0, 0.44, 1],
    [37.4, 0, 0.44, 1],
    [38.25, 0, 0.39, 0.74, 0],
  ],
  'a03-devin-boardwalk': [
    [37.4, 0, 0.57, 0.79, 0],
    [38.25, 0, 0.55, 1],
    [40.4, 0, 0.55, 1, 1, 1.09],
    [41, -0.35, 0.5, 0.77, 0, 1.09],
  ],
  'a03-devin-ridge': [
    [40.4, 0.38, 0.55, 0.76, 0],
    [41, 0, 0.55, 1],
    [42, 0, 0.55, 1],
    [42.62, -0.23, 0.55, 0.92, 0],
  ],
  'a03-devin-trail': [
    [42, 0.23, 0.55, 0.92, 0],
    [42.62, 0, 0.55, 1],
    [43.6, 0, 0.55, 1],
    [44.28, 0, 0.66, 0.77, 0],
  ],
  'a03-devin-kiss': [
    [43.6, 0, 0.36, 0.78, 0],
    [44.28, 0, 0.5, 1],
    [45.1, 0, 0.5, 1],
    [45.8, -0.29, 0.5, 0.75, 0],
  ],
  'a03-devin-tree': [
    [45.1, 0.29, 0.5, 0.75, 0],
    [45.8, 0, 0.5, 1],
    [46.9, 0, 0.5, 1],
    [47.6, 0, 0.55, 0.73, 0],
  ],
  'a03-devin-lookout': [
    [46.9, 0, 0.43, 0.74, 0],
    [47.6, 0, 0.5, 1],
    [48.5, 0, 0.5, 1],
    [49.1, 0, 0.48, 0.8, 0],
  ],
  'a03-devin-gorge': [
    [48.5, 0, 0.55, 0.86, 0],
    [49.1, 0, 0.53, 0.94],
    [49.8, 0, 0.47, 0.94],
  ],
  'a03-devin-valley': [
    [49.8, 0, 0.5, 1, 1, 1.075],
    [52.6, 0, 0.5, 1],
    [53.4, 0, 0.5, 0.84, 0],
  ],
  'a02-devin-platform': [
    [52.6, 0, 0.5, 0.84, 0],
    [53.4, 0, 0.5, 0.921],
    [53.65, 0, 0.5, 0.921],
    [55.05, 0, 0.5, 1],
  ],
};

export function ease(t: number, from: number, to: number) {
  const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}
export function snowPose(t: number) {
  const gap = ease(t, 1.28, 1.98) * (1 - ease(t, 2.14, 3.65));
  const reveal = ease(t, 3.65, 4.43);
  return { gap, reveal, title: reveal * (1 - ease(t, 5.92, 6.85)) };
}

export function printPose(
  id: string,
  t: number,
  aspect: number,
  still: boolean,
) {
  const path = paths[id];
  const next = path.findIndex((mark) => mark[0] > t);
  const a = path[next < 0 ? path.length - 1 : Math.max(0, next - 1)];
  const b = next > 0 ? path[next] : a;
  const u = a === b ? 0 : ease(t, a[0], b[0]);
  const mix = (from: number, to: number) => from + (to - from) * u;
  const paired = (id === 'a02-prom' || id === 'a03-prom-fountain') && !still;
  const pair = paired ? ease(t, 16.4, 17.78) : 0;
  const narrow = Math.min(1, aspect / 1.055);
  const travel = Math.min(1, aspect * 0.56);
  const x = mix(a[1], b[1]) * (paired ? narrow : travel);
  const y = mix(a[2], b[2]);
  const fit = paired
    ? Math.min(
        1,
        (Math.max(0.01, aspect) * 0.94) /
          (0.78 * (id === 'a02-prom' ? 0.56 : 0.75)),
      )
    : 1;
  const scale = mix(a[3], b[3]) * (1 - pair * (1 - narrow / fit));
  const alpha = mix(a[4] ?? 1, b[4] ?? 1);
  const entering = a[4] === 0;
  const aperture =
    entering &&
    !still &&
    [
      'a02-hearts',
      'a03-prom-mirror',
      'a03-devin-lookout',
      'a03-prom-hands',
    ].includes(id);
  const focusPull = !still && id === 'a02-pizza' && t > 11 && t < 11.95;
  const zoom = mix(a[5] ?? 1, b[5] ?? 1);
  return {
    transform: still
      ? `translateY(${(path.find((mark) => mark[4] === undefined || mark[4] === 1)?.[2] ?? 0.5) * 100 - 50}cqh)`
      : `translate3d(${x * 100}cqh, ${(y - 0.5) * 100}cqh,0) scale(${scale})`,
    clip: aperture ? `inset(0 ${50 * (1 - u)}%)` : 'none',
    focus: focusPull ? `blur(${(1 - alpha) * 2.5}px)` : 'none',
    opacity:
      still || aperture
        ? 1
        : entering
          ? Math.min(1, alpha * 1.85)
          : Math.min(1, alpha * 1.35),
    camera: still || zoom === 1 ? 'none' : `scale(${zoom})`,
  };
}
