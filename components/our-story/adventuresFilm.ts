import type { StoryPrint } from './content';
import type { StoryTimeline } from './timeline';

export type AdventuresFrame = NonNullable<StoryPrint['frame']>;
type Plate = readonly [assetId: string, frame: AdventuresFrame];
type ShotMark = readonly [
  id: string,
  beat: string,
  startMs: number,
  primary: Plate,
  carry?: Plate,
];

const wide = [50, 51, 100, 98] as const;
const portrait = (x: number): AdventuresFrame => [x, 50, 56, 98];
const marks: readonly ShotMark[] = [
  ['S01', 'sea.packing', 0, ['a03-sea-fridge', portrait(57)]],
  [
    'S02',
    'sea.beach',
    2000,
    ['a03-beach', [63, 54, 70, 94]],
    ['a03-sea-fridge', [16, 48, 21, 67]],
  ],
  ['S03', 'sea.initials', 3800, ['a03-sand-initials', wide]],
  ['S04', 'sea.dawn', 7800, ['a03-sea-sunrise', portrait(50)]],
  ['S05', 'sea.other-summers', 10100, ['a04-sea-heart', portrait(45)]],
  ['S06', 'sea.other-summers', 11100, ['a04-august-sunrise', portrait(56)]],
  ['S07', 'sea.other-summers', 12200, ['a04-sea-surf', wide]],
  ['S08', 'sea.sandanski', 13200, ['a04-sandanski', [50, 51, 90, 96]]],
  ['M01', 'mountains.musala-trail', 16200, ['a03-musala-hands', portrait(55)]],
  [
    'M02',
    'mountains.musala-summit',
    20100,
    ['a03-musala-summit', [66, 50, 53, 98]],
    ['a03-musala-hands', [23, 51, 31, 76]],
  ],
  ['M03', 'mountains.summits', 22400, ['a03-malyovitsa', wide]],
  ['M04', 'mountains.summits', 23400, ['a03-kutra', wide]],
  ['M05', 'mountains.summits', 24450, ['a03-zabcheto', portrait(56)]],
  ['M06', 'mountains.vihren', 25500, ['a04-vihren-summit', portrait(44)]],
  ['M07', 'mountains.vihren', 26900, ['a04-vihren-ridges', wide]],
  ['M08', 'mountains.pirin', 28500, ['a04-bezbog', portrait(48)]],
  ['M09', 'mountains.pirin', 29800, ['a04-polezhan', portrait(54)]],
  ['M10', 'mountains.rila-facing', 31100, ['a03-rila-facing', wide]],
  ['M11', 'mountains.rila-lakeward', 34300, ['a03-rila-lakeward', wide]],
  ['M12', 'mountains.rila-echo', 37300, ['a04-lakes-together', wide]],
  ['M13', 'mountains.rila-echo', 38500, ['a04-haramiyata', portrait(55)]],
  ['M14', 'mountains.other-trails', 39700, ['a03-rock-ledge', wide]],
  ['M15', 'mountains.other-trails', 40650, ['a04-ray-hut', portrait(47)]],
  ['M16', 'mountains.other-trails', 41600, ['a04-cherni-vrah', portrait(54)]],
  ['W01', 'winter.first-snow', 42600, ['a03-february-snow', portrait(51)]],
  ['W02', 'winter.lettered-snowman', 44600, ['a03-snowman', [50, 50, 77, 99]]],
  [
    'W03',
    'winter.snowball',
    47900,
    ['a03-snowball', [65, 50, 55, 95]],
    ['a03-snowman', [24, 52, 32, 81]],
  ],
  ['W04', 'winter.night-and-day', 49500, ['a03-snow-at-night', portrait(46)]],
  ['W05', 'winter.night-and-day', 50850, ['a03-snow-by-day', portrait(54)]],
  [
    'W06',
    'winter.biggest-snowman',
    52200,
    ['a04-snowman-2024', [50, 49, 72, 99]],
  ],
  ['W07', 'winter.more-snowmen', 56200, ['a04-snowman-2025', wide]],
  ['W08', 'winter.more-snowmen', 58050, ['a04-snowman-2026', portrait(52)]],
];

export const adventuresFilmShots = marks.map(
  ([id, beat, startMs, primary, carry], index) => ({
    id,
    beatId: `c03.${beat}`,
    startMs,
    endMs: marks[index + 1]?.[2] ?? 59_900,
    primary,
    carry,
  }),
);

export const adventuresDissolve = { startMs: 7800, endMs: 8040 };
export const adventuresRilaStartMs = 31_100;
export const travelWindowBeatId = 'c04.window';
export const travelWindowShot = {
  id: 'plane',
  beatId: travelWindowBeatId,
  startMs: 0,
  endMs: 2300,
  primary: ['a04-window', [50, 50, 96, 98]],
  carry: undefined,
} as const satisfies (typeof adventuresFilmShots)[number];

export function projectAdventuresFilm(timeline: StoryTimeline) {
  const first = timeline.intervals.find(
    ({ id }) => id === adventuresFilmShots[0].beatId,
  );
  if (!first) return { timeline, startMs: undefined };
  const startMs = first.startMs;
  const shotsByBeat = new Map<string, (typeof adventuresFilmShots)[number][]>();
  for (const shot of adventuresFilmShots) {
    const group = shotsByBeat.get(shot.beatId) ?? [];
    group.push(shot);
    shotsByBeat.set(shot.beatId, group);
  }
  const startsByAsset = new Map<string, number>();
  for (const interval of timeline.intervals) {
    if (interval.kind !== 'beat' || interval.chapterId !== 'c03') continue;
    const group = shotsByBeat.get(interval.id);
    const photos = timeline.photoPositions.filter(
      ({ beatId }) => beatId === interval.id,
    );
    if (
      !group ||
      group.length !== photos.length ||
      group[0].startMs + startMs !== interval.startMs ||
      group.at(-1)?.endMs !== interval.endMs - startMs
    )
      throw new Error(`Invalid Adventures shot windows: ${interval.id}`);
    group.forEach(({ startMs: from, endMs, primary }, index) => {
      const assetId = primary[0];
      if (
        !Number.isInteger(from) ||
        endMs <= from ||
        photos[index].assetId !== assetId ||
        startsByAsset.has(assetId)
      )
        throw new Error(`Invalid Adventures photo position: ${assetId}`);
      startsByAsset.set(assetId, startMs + from);
    });
  }
  if (startsByAsset.size !== adventuresFilmShots.length)
    throw new Error('Incomplete Adventures film');
  return {
    startMs,
    timeline: {
      ...timeline,
      photoPositions: timeline.photoPositions.map((photo) => ({
        ...photo,
        positionMs:
          photo.chapterId === 'c03'
            ? (startsByAsset.get(photo.assetId) ?? photo.positionMs)
            : photo.positionMs,
      })),
    },
  };
}

export function getAdventuresShotIndex(positionMs: number) {
  return adventuresFilmShots.findLastIndex(
    ({ startMs }) => startMs <= positionMs,
  );
}
