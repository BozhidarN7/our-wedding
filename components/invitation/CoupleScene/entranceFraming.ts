import { MathUtils } from 'three';
import { contactShadowRadius } from './contactShadow';

const groomApproachX = -1.95;
const brideOpeningEdge = 0.88;
const groomStrideDistance = 0.58;

export function entranceFraming(
  left: number,
  right: number,
  stageX: number,
  strideDuration: number,
) {
  const groomCenter =
    stageX + groomApproachX + contactShadowRadius + 0.02 - left;
  const center = Math.min(0, groomCenter, stageX + brideOpeningEdge - right);
  // Negative time repeats the authored stride from beyond the actual left edge.
  const start = ((center - groomCenter) * strideDuration) / groomStrideDistance;
  return { center, start };
}

export function entranceFrame(
  time: number,
  strideDuration: number,
  center: number,
  seek: number,
) {
  const repeats = Math.max(0, Math.ceil(-time / strideDuration) - 1);
  return {
    center: center * (1 - MathUtils.smoothstep(seek, 0, 0.62)),
    groomOffset: -repeats * groomStrideDistance,
    clipTime: (time + (1 + repeats) * strideDuration) / 1000,
  };
}
