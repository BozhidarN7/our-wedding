import type { gsap } from 'gsap';

export const coverFoldEnd = 0.56;
export const coverLandingStart = 0.64;

export function addCoverHinge(
  timeline: gsap.core.Timeline,
  book: HTMLElement,
  board: HTMLElement,
) {
  return timeline
    .fromTo(
      board,
      { rotationY: 0 },
      {
        rotationY: -180,
        duration: coverFoldEnd,
        ease: 'sine.inOut',
        force3D: false,
      },
      0,
    )
    .fromTo(
      book,
      { '--cover-lift': 0, '--opening-paper-edge': 0 },
      {
        '--cover-lift': 1,
        '--opening-paper-edge': 1,
        duration: 0.13,
        ease: 'sine.inOut',
      },
      0,
    )
    .fromTo(
      book,
      { '--cover-light': 0 },
      { '--cover-light': 0.82, duration: 0.26, ease: 'sine.inOut' },
      0,
    )
    .to(book, { '--cover-light': 0, duration: 0.33, ease: 'sine.out' }, 0.26)
    .fromTo(
      book,
      { '--opening-shadow': 0.78, '--opening-shadow-reach': 1 },
      {
        '--opening-shadow': 0.52,
        '--opening-shadow-reach': 0.46,
        duration: 0.34,
        ease: 'sine.inOut',
      },
      0,
    )
    .to(
      book,
      {
        '--opening-shadow': 0.12,
        '--opening-shadow-reach': 0.17,
        duration: 0.27,
        ease: 'sine.out',
      },
      0.34,
    )
    .fromTo(
      book,
      { '--opening-paper-angle': '0deg', '--opening-sheet-rise': '0px' },
      {
        '--opening-paper-angle': '-2.2deg',
        '--opening-sheet-rise': '2.5px',
        duration: 0.18,
        ease: 'sine.inOut',
      },
      0.14,
    )
    .to(
      book,
      {
        '--opening-paper-angle': '0deg',
        '--opening-sheet-rise': '0px',
        duration: 0.3,
        ease: 'sine.inOut',
      },
      0.32,
    );
}
