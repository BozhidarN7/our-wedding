import type { ReunionFrame } from '@/components/our-story/reunionFilm';

type Field = { width: number; height: number };
type Size = Field & { x: number; y: number };
type Print = { id: string; ratio: number; frame: ReunionFrame };
export type ReunionProfile = 'wide' | 'portrait' | 'short';
const gap = 8;
const soloFrame = [50, 49, 94, 93] as const;

function contain(
  field: Field,
  ratio: number,
  [x, y, width, height]: ReunionFrame,
  lane = { left: 0, right: field.width, top: 0, bottom: field.height },
  landmark?: { source: [number, number]; target: [number, number] },
): Size {
  const w = Math.max(
    0,
    Math.min(
      (width * field.width) / 100,
      ((height * field.height) / 100) * ratio,
      lane.right - lane.left,
      (lane.bottom - lane.top) * ratio,
    ),
  );
  const h = w / ratio;
  const centerX = landmark
    ? landmark.target[0] * field.width - (landmark.source[0] - 0.5) * w
    : (x * field.width) / 100;
  const centerY = landmark
    ? landmark.target[1] * field.height - (landmark.source[1] - 0.5) * h
    : (y * field.height) / 100;
  return {
    x: Math.max(lane.left, Math.min(centerX - w / 2, lane.right - w)),
    y: Math.max(lane.top, Math.min(centerY - h / 2, lane.bottom - h)),
    width: w,
    height: h,
  };
}

export function getReunionProfile(
  field: Field,
  short: boolean,
): ReunionProfile {
  if (short) return 'short';
  return field.width >= 800 && field.width / field.height >= 1.3
    ? 'wide'
    : 'portrait';
}

export function getReunionFraming(
  field: Field,
  profile: ReunionProfile,
  primary: Print,
  carry?: Print,
  inspecting = false,
) {
  const full = { left: 0, right: field.width, top: 0, bottom: field.height };
  const isMatch = primary.id === 'a02-hearts' || primary.id === 'a02-pizza';
  const glasses: [number, number] =
    primary.id === 'a02-hearts' ? [0.3, 0.47] : [0.66, 0.42];
  const verticalMatch: [number, number] = [0.5, glasses[1]];
  const solo = contain(
    field,
    primary.ratio,
    soloFrame,
    full,
    isMatch && !inspecting
      ? { source: verticalMatch, target: [0.5, 0.47] }
      : undefined,
  );
  if (inspecting) return { primary: solo };

  if (
    isMatch &&
    carry &&
    profile === 'portrait' &&
    field.width >= 360 &&
    field.height >= 420
  ) {
    const held = contain(field, carry.ratio, [50, 24, 88, 46]);
    const inset = contain(
      field,
      primary.ratio,
      [50, 74, 94, 48],
      { ...full, top: held.y + held.height + gap },
      { source: verticalMatch, target: [0.5, 0.73] },
    );
    if (inset.height >= 90) return { primary: inset, carry: held };
  }

  const lookout = primary.id === 'a03-devin-lookout';
  if (
    lookout &&
    carry &&
    profile === 'portrait' &&
    field.width >= 360 &&
    field.height >= 420
  ) {
    const held = contain(field, carry.ratio, [50, 21, 29, 36]);
    const leading = contain(field, primary.ratio, [50, 63, 94, 55], {
      ...full,
      top: held.y + held.height + gap,
    });
    if (leading.width >= 280 && held.width >= 88)
      return { primary: leading, carry: held };
  }
  if (lookout && carry && profile === 'short') {
    const leading = contain(field, primary.ratio, [62, 50, 64, 92]);
    const held = contain(field, carry.ratio, [16, 50, 24, 76], {
      ...full,
      right: leading.x - gap,
    });
    if (leading.width >= 300 && leading.height >= 169 && held.width >= 80)
      return { primary: leading, carry: held };
  }

  if (profile !== 'wide') {
    const frame =
      primary.id === 'a03-devin-valley'
        ? ([50, 49, 94, 96] as const)
        : primary.id === 'a02-forehead'
          ? ([50, 48, 94, 88] as const)
          : soloFrame;
    return {
      primary: isMatch ? solo : contain(field, primary.ratio, frame),
    };
  }
  const framing = contain(
    field,
    primary.ratio,
    primary.frame,
    primary.id === 'a02-snow' ? { ...full, left: field.width * 0.25 } : full,
  );
  if (!carry) return { primary: framing };

  const lockedCarry =
    isMatch ||
    carry.id === 'a03-school-mirror' ||
    carry.id === 'a03-diploma' ||
    carry.id === 'a03-devin-boardwalk' ||
    carry.id === 'a03-devin-valley';
  const fixed = lockedCarry
    ? contain(field, carry.ratio, carry.frame)
    : framing;
  const companion = lockedCarry ? primary : carry;
  const companionOnLeft =
    companion.frame[0] < (lockedCarry ? carry.frame[0] : primary.frame[0]);
  const lane = companionOnLeft
    ? { ...full, left: field.width * 0.04, right: fixed.x - gap }
    : { ...full, left: fixed.x + fixed.width + gap, right: field.width * 0.96 };
  const other = contain(
    field,
    companion.ratio,
    companion.frame,
    lane,
    isMatch ? { source: glasses, target: [0.39, 0.44] } : undefined,
  );
  const minWidth = lookout ? 88 : 100;
  if (other.width < minWidth || other.height < 90)
    return { primary: lockedCarry ? solo : framing };
  return lockedCarry
    ? { primary: other, carry: fixed }
    : { primary: fixed, carry: other };
}

const boardwalk = {
  fromMs: 38_650,
  toMs: 40_950,
  crop: [0.14, 0.01, 0.82] as const,
};

export function getBoardwalkTransform(
  positionMs: number,
  profile: ReunionProfile,
  still: boolean,
) {
  if (still || positionMs <= boardwalk.fromMs) return 'none';
  const travel = Math.min(
    1,
    (positionMs - boardwalk.fromMs) / (boardwalk.toMs - boardwalk.fromMs),
  );
  const [left, top, endWidth] = boardwalk.crop;
  const maxScale =
    profile === 'wide' ? 1 / endWidth : profile === 'portrait' ? 1.13 : 1.08;
  const fraction =
    (travel * travel * (3 - 2 * travel) * (1 - 1 / maxScale)) / (1 - endWidth);
  const scale = 1 / (1 - (1 - endWidth) * fraction);
  return `translate(${-100 * left * fraction * scale}%, ${-100 * top * fraction * scale}%) scale(${scale})`;
}
