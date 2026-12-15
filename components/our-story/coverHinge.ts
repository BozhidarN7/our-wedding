import type { gsap } from 'gsap';

export const coverFoldEnd = 0.56;
export const coverLandingStart = 0.64;

export function addCoverHinge(
  timeline: gsap.core.Timeline,
  sheet: HTMLElement,
) {
  return timeline.fromTo(
    sheet,
    { rotationY: 0 },
    {
      rotationY: -180,
      duration: coverFoldEnd,
      ease: 'power2.inOut',
      force3D: false,
    },
    0,
  );
}
