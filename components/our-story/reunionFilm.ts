import type { StoryBeat } from './content';

export const april =
  'Беше прекрасно да се видим отново след месец разделени заради ковид';
export const twoWeeks =
  'След още месец разделени прекарахме първите си две седмици под един покрив.';
export const proms = 'Първо дойде моят бал, а после беше ред на Сиси.';
export const graduations =
  'След последния звънец Сиси взе дипломата си. Години по-късно завърших и аз.';
export const devin = 'А първото ни пътуване заедно? Три дни в Девин.';

type Shot = readonly [
  id: string,
  startMs: number,
  primary: string,
  previous: number,
];
const film: readonly Shot[] = [
  ['april.snow', 0, 'a02-snow', 0],
  ['may.together', 7000, 'a02-hearts', 1],
  ['may.pizza', 9350, 'a02-pizza', 1],
  ['may.forehead', 11000, 'a02-forehead', 1],
  ['proms.bozhidar', 14000, 'a02-prom', 1],
  ['proms.fountain-portrait', 16400, 'a03-prom-fountain', 1],
  ['proms.fountain', 19000, 'a03-prom-mirror', 2],
  ['proms.hands', 21000, 'a03-prom-rail', 1],
  ['proms.dress', 22800, 'a03-prom-portrait', 1],
  ['proms.joined-hands', 25000, 'a03-prom-hands', 1],
  ['graduations.last-day', 28000, 'a03-school-mirror', 1],
  ['graduations.evergreen', 29600, 'a03-school-evergreen', 1],
  ['graduations.diplomas', 31200, 'a03-diploma', 1],
  ['graduations.university', 34350, 'a05-graduation', 0],
  ['devin.boardwalk', 37400, 'a03-devin-boardwalk', 1],
  ['devin.paths', 40400, 'a03-devin-ridge', 1],
  ['devin.trail', 42000, 'a03-devin-trail', 1],
  ['devin.lookouts', 43600, 'a03-devin-kiss', 1],
  ['devin.tree', 45100, 'a03-devin-tree', 1],
  ['devin.lookout', 46900, 'a03-devin-lookout', 1],
  ['devin.gorge', 48500, 'a03-devin-gorge', 1],
  ['devin.valley', 49800, 'a03-devin-valley', 0],
  ['devin.platform', 52600, 'a02-devin-platform', 1],
];
const shots = film.map(([id, startMs, primary, previous], index) => ({
  id: 'c02.' + id,
  startMs,
  primary,
  carry: film.slice(index - previous, index).map((shot) => shot[2]),
}));

const captions = [
  [april, 1400, 2000, 6550, 7000],
  [twoWeeks, 7000, 7180, 13700, 13900],
  [proms, 14000, 14180, 20200, 20900],
  [graduations, 28000, 28500, 37000, 37200],
  [devin, 37400, 37580, 43000, 43600],
] as const;

export const reunionFilmDurationMs = 57_000;

export const reunionFilmShots = new Map(shots.map((shot) => [shot.id, shot]));

export const reunionFilmBeats: readonly StoryBeat[] = shots.map(
  ({ id, startMs, primary, carry }, index) => {
    const endMs = film[index + 1]?.[1] ?? reunionFilmDurationMs;
    const cue = captions.find(
      ([, from, , , to]) => from < endMs && to > startMs,
    );
    const captionWindow = cue && {
      fromMs: Math.max(0, cue[1] - startMs),
      toMs: Math.min(endMs, cue[4]) - startMs,
      fadeInMs: Math.max(0, cue[2] - startMs),
      fadeOutMs: cue[4] <= endMs ? cue[4] - cue[3] : 0,
    };
    return {
      id,
      durationMs: endMs - startMs,
      caption: cue?.[0] ?? null,
      captionWindow,
      transition: 'cut',
      reducedMotion: 'cut',
      composition: {
        layout:
          carry.length === 2
            ? 'hero-with-support'
            : carry.length
              ? 'pair'
              : 'single',
        prints: [
          { assetId: primary, role: 'hero', inspect: true },
          ...carry.map((assetId) => ({ assetId, role: 'supporting' as const })),
        ],
      },
    };
  },
);
