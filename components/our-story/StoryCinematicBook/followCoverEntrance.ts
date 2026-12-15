import { gsap } from 'gsap';
import {
  addCoverHinge,
  coverFoldEnd,
  coverLandingStart,
} from '@/components/our-story/coverHinge';
import { followStoryAnimation } from '@/components/our-story/followStoryAnimation';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export function followCoverEntrance(
  playback: StoryPlayback,
  intervalId: string,
  book: HTMLDivElement,
  sheet: HTMLDivElement,
  layer: Element,
  theater: Element,
) {
  const paperPrint = book.querySelector('figure')?.firstElementChild;
  const screenPrint = theater.querySelector(
    '[data-opening-picture] figure',
  )?.firstElementChild;
  let alignment: ReturnType<typeof measureAlignment> | undefined;

  function measureAlignment() {
    const paper = paperPrint?.getBoundingClientRect();
    const screen = screenPrint?.getBoundingClientRect();
    if (!paper?.width || !paper.height || !screen?.width || !screen.height) {
      return { x: 0, y: 0, scaleX: 1, scaleY: 1 };
    }
    return {
      x: paper.left - screen.left,
      y: paper.top - screen.top,
      scaleX: paper.width / screen.width,
      scaleY: paper.height / screen.height,
    };
  }

  function matchPrint() {
    return (alignment ??= measureAlignment());
  }

  const roll = addCoverHinge(gsap.timeline({ paused: true }), sheet)
    .fromTo(
      book,
      { '--open-spread': 0 },
      { '--open-spread': 1, duration: coverFoldEnd, ease: 'power2.inOut' },
      0,
    )
    .set(book, { '--paper-visible': 'visible' }, 0.1)
    .fromTo(
      layer,
      { opacity: 1 },
      { opacity: 0, duration: 0.36, ease: 'sine.inOut' },
      coverLandingStart,
    )
    .fromTo(
      layer,
      { '--entrance-masthead': 1 },
      { '--entrance-masthead': 0, duration: 0.15, ease: 'sine.in' },
      coverLandingStart,
    )
    .fromTo(
      theater,
      { '--theater-picture': 0 },
      { '--theater-picture': 1, duration: 0.21, ease: 'sine.out' },
      0.79,
    )
    .fromTo(
      theater,
      { '--entrance-ink': '#321d24' },
      { '--entrance-ink': '#fff3e7', duration: 0, immediateRender: false },
      0.82,
    );
  if (paperPrint && screenPrint) {
    roll
      .fromTo(
        screenPrint,
        {
          transformOrigin: 'top left',
          x: () => matchPrint().x,
          y: () => matchPrint().y,
          scaleX: () => matchPrint().scaleX,
          scaleY: () => matchPrint().scaleY,
        },
        {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 0.36,
          ease: 'sine.inOut',
          immediateRender: false,
        },
        coverLandingStart,
      )
      .set(
        theater,
        { '--paper-print': 0, '--screen-print': 1 },
        coverLandingStart,
      );
  }

  return followStoryAnimation(playback, intervalId, roll);
}
