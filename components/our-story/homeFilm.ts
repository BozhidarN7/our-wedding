import { homeChapter } from './homeChapter';
import {
  leafAngle,
  readable,
  travelCues,
  travelPose,
  travelShots,
} from './travelFilm';

const [kitchen, rooms, comparison, bedroom] = homeChapter.pages[0].beats;
const widening = kitchen.durationMs;
const cut = widening + rooms.durationMs;
const pink = cut + comparison.durationMs;
export const homeEnd = pink + bedroom.durationMs;
export const homeOffsets = new Map<string, number>([
  [kitchen.id, 0],
  [rooms.id, widening],
  [comparison.id, cut],
  [bedroom.id, pink],
]);

export const [before] = kitchen.composition.prints;
export const [door, blue] = rooms.composition.prints;
export const after = comparison.composition.prints[1];
export const ready = bedroom.composition.prints[1];

export function homeTraces(assetId: string) {
  return assetId === before.assetId
    ? [
        'M0 43 L53 57 56 73 145 88 164 86 191 92 394 61',
        'M191 92 L191 160 M0 138 L189 135 380 136',
        'M117 213 L176 194 185 196 M297 202 L369 214',
      ]
    : ['M0 65 L255 74 400 8', 'M255 74 L260 278 210 288'];
}

const shots = {
  threshold: [door],
  crossing: [door, blue],
  ladder: [blue],
  passage: [blue, before],
  original: [before],
  kitchen: [before, after],
  finished: [after],
  pink: [door],
  bedroom: [door, ready],
  solo: [ready],
};

export function homeShot(
  id: string,
  elapsed: number,
  still: boolean,
): keyof typeof shots | undefined {
  const offset = homeOffsets.get(id);
  if (offset === undefined) return;
  const at = offset + elapsed;
  if (at < (still ? 2450 : 1850)) return 'threshold';
  if (!still && at < 2860) return 'crossing';
  if (at < (still ? 4260 : 3890)) return 'ladder';
  if (!still && at < 4620) return 'passage';
  if (at < (still ? 6900 : 6000)) return 'original';
  if (!still && at < 7620) return 'kitchen';
  if (at < 8950) return 'finished';
  if (at < (still ? 10600 : 9620)) return 'pink';
  if (!still && at < 11450) return 'bedroom';
  return 'solo';
}

export function homeFocus(shot: keyof typeof shots) {
  return (shot === 'crossing' ? door : shots[shot].at(-1)!).assetId;
}

export function homeLayers(
  shot: ReturnType<typeof homeShot>,
  primary: string,
  under?: string,
) {
  if (under) return [under, primary];
  return shot ? shots[shot].map((print) => print.assetId) : [primary];
}

function homeCamera(at: number, still: boolean) {
  const move = (a: number, b: number) => ease(at, a, b, still);
  const intimate = at >= 8950;
  const plane = intimate ? move(9620, 11450) : move(6000, 7620);
  return {
    reach: still ? 0 : move(1100, 2860),
    aperture: move(1850, 2860),
    glide: still ? 1 : move(2000, 4620),
    passage: move(3890, 4620),
    approach: still ? 1 : move(3890, 5480),
    trace: still ? 0 : intimate ? move(9060, 9700) : move(5000, 6200),
    drawing: still ? 0 : 1 - (intimate ? move(9610, 9950) : move(6000, 6340)),
    plane,
    light: still ? 0 : Math.sin(Math.PI * plane),
    settleRoom: still
      ? 0
      : intimate
        ? 1 - move(10500, 12500)
        : 1 - move(7200, 8950),
    heading: 1 - move(5000, 5750) + move(6900, 7400),
    warmth: 0.72 * move(5500, 7100) + 0.28 * move(9210, 11500),
  };
}

function ease(at: number, start: number, end: number, still: boolean) {
  if (still) return Number(at >= end);
  const x = Math.min(1, Math.max(0, (at - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function homePose(id: string, elapsed: number, still: boolean) {
  const offset = homeOffsets.get(id);
  const at = elapsed + (offset ?? 0);
  const move = (start: number, end: number) => ease(at, start, end, still);
  if (offset === undefined) {
    if (id === 'c04.alpine-heart') {
      const [from, to] = travelCues.at(-1)!;
      return {
        ...travelPose(id, elapsed, still),
        line: readable(elapsed + travelShots.at(-1)!.startMs, from, to, still),
      };
    }
    return { paper: 1 - move(620, 2140), angle: 0, line: 0 };
  }
  return {
    paper: 1 - move(420, 1270) + move(13900, 14950),
    angle: leafAngle(at - homeEnd, still),
    camera: homeCamera(at, still),
    date:
      at < cut
        ? 1 - move(3200, 3780)
        : move(6740, 7350) * (1 - move(8470, 8900)),
    line: move(11500, 12050) * (1 - move(14000, 14450)),
  };
}
