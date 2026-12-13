import { adventuresDissolve } from '@/components/our-story/adventuresFilm';

const cues = [
  {
    id: 'summer',
    text: 'Първото ни лято в Созопол',
    times: [650, 800, 3450, 3650],
  },
  { id: 'place', text: 'Сандански', times: [13450, 13600, 15900, 16100] },
  {
    id: 'mountain',
    text: 'Ръка за ръка до върха',
    times: [16800, 17000, 21950, 22150],
  },
  {
    id: 'winter',
    text: 'Снегът ни стигаше за цялото щастие на света',
    times: [48050, 48200, 51900, 52100],
  },
] as const;

type Cue = (typeof cues)[number];

export function getAdventuresCue(startMs: number, endMs: number) {
  return cues.find(({ times: [from, , , to] }) => from < endMs && to > startMs);
}

function progress(at: number, from: number, to: number) {
  return Math.min(1, Math.max(0, (at - from) / (to - from)));
}

function ease(at: number) {
  return at * at * (3 - 2 * at);
}

export function getAdventuresPose(
  at: number,
  shotId: string,
  reduced: boolean,
  cue?: Cue,
) {
  const [from, full, fade, to] = cue?.times ?? [0, 0, 0, 0];
  const opacity =
    !cue || at < from || at >= to
      ? 0
      : reduced
        ? Number(at >= full && at < fade)
        : Math.min(progress(at, from, full), 1 - progress(at, fade, to));
  const hands = ease(progress(at, 16650, 18350));
  return {
    opacity,
    dissolve: reduced
      ? 1
      : progress(at, adventuresDissolve.startMs, adventuresDissolve.endMs),
    handsScale:
      !reduced && (shotId === 'M01' || shotId === 'M02') ? 1 + hands * 0.06 : 1,
    handsX: `${55 - 2 * hands}%`,
    handsY: `${56 + 20 * hands}%`,
    rilaScale:
      !reduced && shotId === 'M10'
        ? 1.05 - ease(progress(at, 31450, 32650)) * 0.05
        : 1,
  };
}
