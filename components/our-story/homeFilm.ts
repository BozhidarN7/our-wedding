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

export function homeShot(id: string, elapsed: number, still: boolean) {
  const at = (homeOffsets.get(id) ?? 0) + elapsed;
  if (id === bedroom.id) return at >= 13600 ? 'solo' : 'bedroom';
  if (id === comparison.id) return 'kitchens';
  if (id === rooms.id) {
    if (at >= (still ? 4300 : 4120)) return 'blue';
    if (still || at >= 3180) return 'door';
  }
  return 'hold';
}

export function homeLayers(
  shot: ReturnType<typeof homeShot>,
  primary: string,
  under?: string,
) {
  if (under) return [under, primary];
  switch (shot) {
    case 'blue':
      return [primary, door.assetId, blue.assetId];
    case 'door':
      return [primary, door.assetId];
    case 'kitchens':
      return [primary, after.assetId];
    case 'bedroom':
      return [door.assetId, primary];
    default:
      return [primary];
  }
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
    witness: still ? Number(at >= widening) : move(widening, 3480),
    doorway: still ? Number(at >= widening) : move(3180, 3440),
    blue: move(4120, 4300),
    date: at < cut ? 1 - move(2880, widening) : 1 - move(8240, 8360),
    line: still
      ? Number(at >= 8540 && at < 13260)
      : move(8380, 8540) * (1 - move(13260, 13440)),
  };
}
