import type { StoryAlbum } from './content';
import { travelChapter } from './travelChapter';

const marks = [
  ['window', 0, 'T'],
  ['paris', 2200, 'T'],
  ['clouds', 6200, 'T'],
  ['naples', 7400, 'T'],
  ['vesuvius', 8750, 'W'],
  ['pompeii', 10150, 'W', 180],
  ['rome', 11550, 'T'],
  ['corfu', 13500, 'X'],
  ['barcelona', 15750, 'T'],
  ['zadar-together', 17900, 'W'],
  ['zadar-sunset', 19200, 'W'],
  ['plitvice', 20350, 'W'],
  ['milan', 21800, 'T'],
  ['lugano', 23050, 'W', 160],
  ['como', 24400, 'W'],
  ['zagreb', 27000, 'T'],
  ['alpine-heart', 28150, 'W'],
  ['bled', 29500, 'X'],
  ['venice', 30850, 'T'],
] as const;

export const travelShots = marks.map(
  ([name, startMs, frame, overlap = 0], i) => {
    const beat = travelChapter.pages[0].beats[i];
    const endMs = marks[i + 1]?.[1] ?? 35700;
    if (beat.id !== 'c04.' + name || endMs <= startMs + overlap)
      throw new Error('Invalid travel mark ' + name);
    return {
      id: beat.id,
      assetId: beat.composition.prints![0].assetId,
      startMs,
      endMs,
      frame,
      overlap,
    };
  },
);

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
                beats: page.beats.map((beat, i) => {
                  const shot = travelShots[i];
                  if (
                    shot.id !== beat.id ||
                    beat.composition.prints?.[0]?.assetId !== shot.assetId
                  )
                    throw new Error('Unexpected travel print ' + beat.id);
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
  [1300, 3400, 'Първият ми полет — с теб.'],
  [7550, 10850, 'Побрахме залива в сърце от пръсти.'],
  [11700, 13350, 'Нашето малко „ние“ в Рим.'],
  [13950, 15600, 'Онова синьо на Корфу.'],
  [15970, 17750, 'В Барселона погледнахме нагоре.'],
  [18050, 21550, 'Хърватия ни остана в очите.'],
  [21950, 24150, 'Все намирахме път един към друг.'],
  [27150, 30600, 'Още нещо, което исках да видя с теб.'],
  [31050, 32850, 'Още завои по пътя ни.'],
] as const;

export function readable(at: number, from: number, to: number, still: boolean) {
  if (still) return Number(at >= from && at < to);
  return Math.max(0, Math.min(1, 1 + (at - from) / 120, 1 + (to - at) / 120));
}

function progress(at: number, from: number, to: number, still = false) {
  if (still) return Number(at >= to);
  const t = Math.max(0, Math.min(1, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// Each gateway uses its own picture start as zero, including the origin's turn.
export function travelPose(id: string, at: number, still: boolean) {
  const winter = id === 'c03.winter.more-snowmen';
  const venice = id === 'c04.venice';
  const turn = venice ? at - 4850 : winter ? at - 3700 : 0;
  const angle = still
    ? 0
    : winter
      ? 180 * progress(turn, 0, 600)
      : 14 * progress(turn, 0, 140) +
        146 * progress(turn, 140, 600) +
        20 * progress(turn, 600, 800);
  const paper = winter
    ? progress(at, 2700, 3450, still)
    : venice
      ? progress(at, 3150, 4500, still)
      : id === 'c04.window'
        ? 1 - progress(at, 420, 1620, still)
        : id === 'c05.kitchen-before'
          ? 1 - progress(at, 420, 1270, still)
          : 0;
  return {
    paper,
    angle,
    close: id === 'c04.como' && !still ? 1 - progress(at, 380, 1200) : 0,
    rooms:
      id === 'c05.unfinished-rooms' ? (still ? 1 : progress(at, 0, 560)) : 0,
  };
}
