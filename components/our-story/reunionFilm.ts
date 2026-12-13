import type { StoryBeat, StoryPrint } from './content';

export const april =
  'Беше прекрасно да се видим отново след месец разделени заради ковид';
export const twoWeeks =
  'След още месец разделени прекарахме първите си две седмици под един покрив.';
export const proms = 'Първо дойде моят бал, а после беше ред на Сиси.';
export const graduations =
  'След последния звънец Сиси взе дипломата си. Години по-късно завърших и аз.';
export const devin = 'А първото ни пътуване заедно? Три дни в Девин.';

export type ReunionFrame = NonNullable<StoryPrint['frame']>;
type FilmPrint = readonly [string, ReunionFrame];
type FilmShot = readonly [
  id: string,
  startMs: number,
  primary: FilmPrint,
  carry?: FilmPrint,
];

const forehead = ['a02-forehead', [60, 48, 53, 92]] as const;
const school = ['a03-school-mirror', [34, 49, 51, 86]] as const;
const diploma = ['a03-diploma', [34, 48, 49, 90]] as const;
const boardwalk = ['a03-devin-boardwalk', [59, 48, 54, 93]] as const;
const valley = ['a03-devin-valley', [52, 49, 92, 96]] as const;

const film = [
  ['april.snow', 0, ['a02-snow', [62, 49, 71, 79]]],
  ['may.forehead', 7000, forehead],
  ['may.together', 9000, ['a02-hearts', [39, 44, 37, 69]], forehead],
  ['may.pizza', 11350, ['a02-pizza', [39, 44, 49, 38]], forehead],
  ['proms.bozhidar', 14000, ['a02-prom', [36, 49, 49, 90]]],
  [
    'proms.fountain',
    16400,
    ['a03-prom-mirror', [65, 47, 51, 83]],
    ['a02-prom', [29, 51, 30, 58]],
  ],
  [
    'proms.fountain-portrait',
    17850,
    ['a03-prom-fountain', [68, 47, 51, 91]],
    ['a03-prom-mirror', [27, 45, 33, 65]],
  ],
  [
    'proms.hands',
    21200,
    ['a03-prom-rail', [34, 48, 45, 87]],
    ['a03-prom-fountain', [70, 47, 27, 64]],
  ],
  [
    'proms.joined-hands',
    22650,
    ['a03-prom-hands', [65, 49, 53, 88]],
    ['a03-prom-rail', [26, 49, 29, 60]],
  ],
  ['proms.dress', 26000, ['a03-prom-portrait', [50, 49, 70, 94]]],
  ['graduations.last-day', 30400, school],
  [
    'graduations.evergreen',
    31800,
    ['a03-school-evergreen', [66, 49, 43, 86]],
    school,
  ],
  ['graduations.diplomas', 33400, diploma],
  [
    'graduations.university',
    35350,
    ['a05-graduation', [67, 48, 49, 90]],
    diploma,
  ],
  ['devin.boardwalk', 37400, boardwalk],
  ['devin.paths', 42400, ['a03-devin-ridge', [24, 35, 34, 41]], boardwalk],
  ['devin.trail', 44050, ['a03-devin-trail', [24, 51, 37, 43]], boardwalk],
  ['devin.lookouts', 45700, ['a03-devin-kiss', [56, 49, 66, 92]]],
  ['devin.tree', 46800, ['a03-devin-tree', [35, 49, 46, 90]]],
  [
    'devin.lookout',
    47900,
    ['a03-devin-lookout', [65, 49, 62, 70]],
    ['a03-devin-tree', [21, 49, 25, 61]],
  ],
  ['devin.valley', 49000, valley],
  ['devin.gorge', 54000, ['a03-devin-gorge', [20, 52, 23, 65]], valley],
  ['devin.platform', 55500, ['a02-devin-platform', [20, 52, 23, 65]], valley],
] as const satisfies readonly FilmShot[];

const captions = [
  [april, 0, 0, 7000, 7000],
  [twoWeeks, 7000, 7180, 13700, 13900],
  [proms, 14000, 14180, 20500, 20700],
  [graduations, 30400, 30580, 37000, 37200],
  [devin, 37400, 37580, 45420, 45650],
] as const;

export const reunionFilmDurationMs = 57_000;

export const reunionFilmShots = new Map(
  film.map(([id, startMs, primary, carry]: FilmShot) => [
    `c02.${id}`,
    { startMs, primary, carry },
  ]),
);

export const reunionFilmBeats: readonly StoryBeat[] = film.map(
  ([id, startMs, primary, carry]: FilmShot, index) => {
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
      id: `c02.${id}`,
      durationMs: endMs - startMs,
      caption: cue?.[0] ?? null,
      captionWindow,
      transition: 'cut',
      reducedMotion: 'cut',
      composition: {
        layout: carry ? 'pair' : 'single',
        prints: [
          {
            assetId: primary[0],
            frame: primary[1],
            role: 'hero',
            inspect: true,
          },
          ...(carry
            ? [
                {
                  assetId: carry[0],
                  frame: carry[1],
                  role: 'supporting' as const,
                },
              ]
            : []),
        ],
      },
    };
  },
);
