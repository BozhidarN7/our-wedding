import type { StoryAlbum, StoryBeat } from './content';

export const reflections = {
  trail: 'С теб всяка посока се оказа правилната.',
  summer: 'Първото ни море заедно.',
  heart: 'Сандански',
  mountain:
    'Ръка за ръка до върха, където целият свят се побираше в един поглед.',
  snowPlay: 'Забавления в снега.',
  winter: 'Не беше важно къде сме. Важно беше, че сме заедно.',
};

// Start, print, shared composition, optional reflection.
type Group =
  | 'trail'
  | 'coast'
  | 'sand'
  | 'dawn'
  | 'hands'
  | 'wood'
  | 'return'
  | 'peaks'
  | 'rila'
  | 'hike'
  | 'lake'
  | 'play'
  | 'snow'
  | 'day'
  | 'lamp';
type Mark = readonly [number, string, Group, (keyof typeof reflections)?];
const marks: readonly Mark[] = [
  [0, 'a03-musala-hands', 'trail', 'trail'],
  [5000, 'a03-beach', 'coast', 'summer'],
  [6100, 'a03-sea-fridge', 'coast', 'summer'],
  [8000, 'a03-sand-initials', 'sand', 'summer'],
  [11000, 'a03-sea-sunrise', 'dawn', 'summer'],
  [12100, 'a04-august-sunrise', 'dawn', 'summer'],
  [13600, 'a04-sea-surf', 'dawn', 'summer'],
  [15000, 'a04-sea-heart', 'hands'],
  [17400, 'a04-sandanski', 'wood', 'heart'],
  [20400, 'a03-musala-hands', 'return'],
  [22500, 'a03-musala-summit', 'peaks'],
  [24400, 'a03-malyovitsa', 'peaks'],
  [25750, 'a03-kutra', 'peaks'],
  [27100, 'a03-zabcheto', 'peaks'],
  [28400, 'a04-bezbog', 'peaks'],
  [29700, 'a04-polezhan', 'peaks'],
  [31000, 'a04-vihren-summit', 'peaks'],
  [32500, 'a04-vihren-ridges', 'peaks', 'mountain'],
  [36800, 'a03-rila-facing', 'rila', 'mountain'],
  [38500, 'a03-rila-lakeward', 'rila'],
  [40200, 'a04-ray-hut', 'hike'],
  [41200, 'a03-rock-ledge', 'hike'],
  [42300, 'a04-cherni-vrah', 'hike'],
  [43500, 'a04-haramiyata', 'lake'],
  [44800, 'a04-lakes-together', 'lake'],
  [47000, 'a03-february-snow', 'play', 'snowPlay'],
  [48100, 'a03-snowball', 'play', 'snowPlay'],
  [49300, 'a03-snowman', 'play', 'snowPlay'],
  [50800, 'a04-snowman-2025', 'snow'],
  [51900, 'a04-snowman-2026', 'snow'],
  [53000, 'a04-snowman-2024', 'snow'],
  [54500, 'a03-snow-by-day', 'day'],
  [55900, 'a03-snow-at-night', 'lamp', 'winter'],
];

export const adventuresFilmShots = marks.map(
  ([startMs, assetId, group, cue], i) => ({
    startMs,
    endMs: marks[i + 1]?.[0] ?? 59900,
    assetId,
    group,
    cue,
    id: 'c03.' + group + '.' + assetId,
  }),
);
export type AdventureShot = (typeof adventuresFilmShots)[number];
export const firstAdventure = adventuresFilmShots[0];
export const lastAdventure = adventuresFilmShots.at(-1)!;

// Manual groups remain independent. The trail reprise is a second seekable mark.
export function projectAdventuresFilm(album: StoryAlbum): StoryAlbum {
  return {
    ...album,
    chapters: album.chapters.map((chapter) =>
      chapter.id !== 'c03'
        ? chapter
        : {
            ...chapter,
            pages: chapter.pages.map((page) => ({
              ...page,
              beats: adventuresFilmShots.map(
                ({ id, startMs, endMs, assetId, cue }): StoryBeat => ({
                  id,
                  durationMs: endMs - startMs,
                  caption: cue ? reflections[cue] : null,
                  composition: {
                    layout: 'single',
                    prints: [{ assetId, role: 'hero', inspect: true }],
                  },
                  leftPrints: 0,
                  transition: 'cut',
                  reducedMotion: 'cut',
                }),
              ),
            })),
          },
    ),
  };
}
export function getAdventuresShotIndex(positionMs: number) {
  return adventuresFilmShots.findLastIndex(
    ({ startMs }) => startMs <= positionMs,
  );
}

// Keep the outgoing composition mounted for the first shot of each dissolve.
const dissolves: Partial<Record<Group, number>> = {
  coast: 540,
  dawn: 480,
  play: 540,
  lamp: 540,
};
export function dissolveDuration(shot: AdventureShot) {
  const previous = adventuresFilmShots[adventuresFilmShots.indexOf(shot) - 1];
  return previous?.group === shot.group ? 0 : (dissolves[shot.group] ?? 0);
}
export function layersFor(shot: AdventureShot, still: boolean) {
  if (still) return [shot];
  const index = adventuresFilmShots.indexOf(shot);
  if (shot.group === 'peaks')
    return adventuresFilmShots
      .slice(index - 1, index + 2)
      .filter((s) => s.group === 'peaks');
  if (shot.group === 'rila') return [shot];
  const departing = dissolveDuration(shot)
    ? adventuresFilmShots[index - 1].group
    : undefined;
  return adventuresFilmShots.filter(
    (s) => s.group === shot.group || s.group === departing,
  );
}
