import type { StoryAlbum } from './content';
import { travelChapter } from './travelChapter';

const marks = [
  ['window', 0],
  ['clouds', 3400],
  ['paris', 5200, 650],
  ['naples', 9000, 420],
  ['vesuvius', 10200],
  ['pompeii', 11500, 490],
  ['rome', 12700, 480],
  ['corfu', 14100, 480],
  ['barcelona', 15700, 510],
  ['zadar-sunset', 17300, 480],
  ['zadar-together', 18300, 700],
  ['plitvice', 20150, 650],
  ['milan', 22100, 450],
  ['lugano', 23400, 480],
  ['como', 25100, 500],
  ['zagreb', 26900, 440],
  ['bled', 28100, 470],
  ['venice', 29400, 490],
  ['alpine-heart', 30850],
] as const;

export const travelShots = marks.map(([name, startMs, overlap = 0], i) => {
  const beat = travelChapter.pages[0].beats.find((b) => b.id === 'c04.' + name);
  const endMs = marks[i + 1]?.[1] ?? 35700;
  if (!beat || endMs <= startMs + overlap)
    throw new Error('Invalid travel mark ' + name);
  return {
    id: beat.id,
    assetId: beat.composition.prints![0].assetId,
    startMs,
    endMs,

    overlap,
  };
});

export function projectTravelFilm(album: StoryAlbum): StoryAlbum {
  return {
    ...album,
    chapters: album.chapters.map((chapter) =>
      chapter.id !== 'c04'
        ? chapter
        : {
            ...chapter,
            pages: chapter.pages.map((page) => {
              if (page.beats.length !== travelShots.length)
                throw new Error('Incomplete travel film');
              return {
                ...page,
                beats: travelShots.map((shot) => {
                  const beat = page.beats.find((b) => b.id === shot.id);
                  if (
                    !beat ||
                    beat.composition.prints?.[0]?.assetId !== shot.assetId
                  )
                    throw new Error('Unexpected travel print ' + shot.id);
                  return {
                    ...beat,
                    durationMs: shot.endMs - shot.startMs,
                    transition: 'cut' as const,
                    revealMs: undefined,
                  };
                }),
              };
            }),
          },
    ),
  };
}

export const travelCues = [
  [3020, 5040, 'Първият ми полет — с теб.'],
  [
    5600,
    8830,
    'В първия ми полет към Париж открих колко по-широк е светът, когато го гледам с теб.',
  ],
  [
    17600,
    21900,
    'От последната светлина в Задар до тихото зелено на Плитвице, Хърватия ни остана в очите.',
  ],
  [31100, 33750, 'Но имаше едно място, което искахме да създадем сами.'],
] as const;

export function readable(at: number, from: number, to: number, still: boolean) {
  if (still) return Number(at >= from && at < to);
  return Math.max(0, Math.min(1, 1 + (at - from) / 120, 1 + (to - at) / 120));
}

export function progress(at: number, from: number, to: number, still = false) {
  if (still) return Number(at >= to);
  const t = Math.max(0, Math.min(1, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function leafAngle(turn: number, still: boolean) {
  return still
    ? 0
    : 14 * progress(turn, 0, 140) +
        146 * progress(turn, 140, 600) +
        20 * progress(turn, 600, 800);
}

// Each gateway uses its own picture start as zero, including the origin's turn.
export function travelPose(id: string, at: number, still: boolean) {
  const winter = id === 'c03.winter.more-snowmen';
  const heart = id === 'c04.alpine-heart';
  const turn = heart ? at - 4850 : winter ? at - 3700 : 0;
  const angle = still
    ? 0
    : winter
      ? 180 * progress(turn, 0, 600)
      : leafAngle(turn, still);
  const paper = winter
    ? progress(at, 2700, 3450, still)
    : heart
      ? progress(at, 3150, 4500, still)
      : 0;
  return { paper, angle };
}
