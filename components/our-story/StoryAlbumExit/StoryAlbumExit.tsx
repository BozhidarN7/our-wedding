'use client';

import { gsap } from 'gsap';
import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import styles from './StoryAlbumExit.module.css';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';
import { StoryBackCover } from '@/components/our-story/StoryBackCover';
import type { StoryAlbum } from '@/components/our-story/content';

export type AlbumExit = {
  fromBack: boolean;
  picture?: string;
  inline?: { top: number; height: number };
};

const reducedMotion = '(prefers-reduced-motion: reduce)';
const cinematicStages =
  '[data-story-entrance-layer], [data-first-chapter], [data-story-reunion-stage], [data-story-optical-stage], [data-story-proposal-stage]';

function getSource(page: HTMLElement, fromBack: boolean) {
  return page.querySelector<HTMLElement>(
    fromBack ? '[data-story-back-cover]' : '[data-story-book], [data-book]',
  );
}

export function getAlbumExit(
  trigger: HTMLElement,
  fromBack: boolean,
  cinematic = false,
): AlbumExit | undefined {
  const motion = window.matchMedia?.(reducedMotion);
  if (!motion || motion.matches || !trigger.getBoundingClientRect().width)
    return;
  if (!CSS.supports('transform-style', 'preserve-3d')) return;

  const page = trigger.closest('main');
  if (!page) return;

  // A finished film is already back on the album desk.
  const immersive =
    cinematic &&
    !fromBack &&
    Array.from(page.querySelectorAll(cinematicStages)).some(
      (stage) => Number(getComputedStyle(stage).opacity) > 0,
    );
  const source = immersive ? null : getSource(page, fromBack);
  const bounds = source?.getBoundingClientRect();
  if (!immersive && (!source || !bounds?.height)) return;

  const pictures = (source ?? page).querySelectorAll<HTMLImageElement>(
    '[data-proposal-hero] img, [data-asset]:not([data-memory-layer]) img, [data-book-side] img',
  );
  const image = Array.from(pictures ?? []).findLast(
    (item) => item.naturalWidth && item.getBoundingClientRect().width > 0,
  );

  return {
    fromBack,
    picture: !fromBack ? image?.currentSrc : undefined,
    inline:
      source && bounds
        ? {
            top: bounds.top - page.getBoundingClientRect().top,
            height: bounds.height,
          }
        : undefined,
  };
}

type StoryAlbumExitProps = Pick<StoryAlbum, 'title' | 'cover'> & {
  exit: AlbumExit;
  onReveal: () => void;
  onFinish: () => void;
};

function interval(at: number, start: number, end: number) {
  const t = gsap.utils.clamp(0, 1, (at - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function StoryAlbumExit({
  exit,
  title,
  cover,
  onReveal,
  onFinish,
}: StoryAlbumExitProps) {
  const stage = useRef<HTMLDivElement>(null);
  const reveal = useEffectEvent(onReveal);
  const finish = useEffectEvent(onFinish);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const motion = window.matchMedia(reducedMotion);
    if (motion.matches) {
      reveal();
      finish();
      return;
    }

    const playhead = { time: 0 };
    const { fromBack, inline } = exit;
    const page = element.parentElement;
    const coverSource = inline && page ? getSource(page, fromBack) : null;
    const source =
      coverSource?.closest<HTMLElement>('[data-story-finished]') ?? coverSource;
    const sourceOpacity = source?.style.opacity;
    const computedOpacity = source
      ? Number(getComputedStyle(source).opacity)
      : 1;
    const motionStart = fromBack ? 0.13 : 0.24;
    const contact = fromBack ? 0.78 : 1.04;
    const landing = contact + 0.13;
    const duration = landing + 0.52;
    const book = element.querySelector<HTMLElement>('[data-exit-book]');
    let destination: { x: number; y: number; z: number } | undefined;

    function paint() {
      if (!element) return;
      const { time } = playhead;
      const turn = interval(time, motionStart, contact);
      const lift = Math.sin(Math.PI * turn);
      const pressure = interval(time, contact, contact + 0.07);
      const release = interval(time, contact + 0.07, landing);
      const clamp = pressure * (2 - release);
      if (!destination && time >= contact && book) {
        const cover = element.parentElement?.querySelector<HTMLElement>(
          '[data-story-album-cover]:not([data-story-album-exit] *)',
        );
        if (cover?.offsetWidth) {
          const bounds = cover.getBoundingClientRect();
          const stageBounds = element.getBoundingClientRect();
          const bookBounds = book.getBoundingClientRect();
          const frameWidth = book.offsetWidth / 2;
          const frameHeight = book.offsetHeight;
          const distance = parseFloat(getComputedStyle(element).perspective);
          const projection = Math.min(
            cover.offsetWidth / frameWidth,
            (stageBounds.height * 0.88) / frameHeight,
          );
          const center = stageBounds.top + stageBounds.height / 2;
          const targetY = gsap.utils.clamp(
            stageBounds.top + (frameHeight * projection) / 2,
            stageBounds.bottom - (frameHeight * projection) / 2,
            bounds.top + bounds.height / 2,
          );

          // Move the camera toward the front cover while the book keeps its dimensions.
          destination = {
            x:
              (bounds.left +
                bounds.width / 2 -
                (stageBounds.left + stageBounds.width / 2)) /
              projection,
            y:
              (targetY - center) / projection -
              (bookBounds.top + bookBounds.height / 2 - center),
            z: distance * (1 - 1 / projection),
          };
        }
      }
      const camera = destination ? interval(time, landing, duration - 0.13) : 0;
      const arrival = interval(time, 0, motionStart);
      if (source)
        source.style.opacity = String(computedOpacity * (1 - arrival));

      const pose = {
        '--exit-angle': `${-180 * turn}deg`,
        '--exit-camera': camera,
        '--exit-x': `${(destination?.x ?? 0) * camera}px`,
        '--exit-y': `${(destination?.y ?? 0) * camera}px`,
        '--exit-z': `${(destination?.z ?? 0) * camera}px`,
        '--exit-lift': lift,
        '--exit-reach': Math.max(0, -Math.cos(Math.PI * turn)),
        '--exit-pan': interval(turn, 0.3, 0.96),
        '--exit-compression': `${clamp}px`,
        '--exit-light': arrival,
        '--exit-opacity': 1 - interval(time, duration - 0.22, duration),
      };
      for (const [property, value] of Object.entries(pose)) {
        element.style.setProperty(property, String(value));
      }
    }

    const timeline = gsap.timeline({ onComplete: () => finish() });
    timeline.to(playhead, {
      time: duration,
      duration,
      ease: 'none',
      onUpdate: paint,
    });
    timeline.call(() => reveal(), [], contact - 0.1);
    function settle(event: MediaQueryListEvent) {
      if (event.matches) timeline.progress(1);
    }
    motion.addEventListener('change', settle);
    paint();
    return () => {
      motion.removeEventListener('change', settle);
      timeline.kill();
      if (source) source.style.opacity = sourceOpacity ?? '';
    };
  }, [exit]);

  return (
    <div
      ref={stage}
      className={styles.stage}
      data-story-album-exit=""
      data-exit-inline={exit.inline ? '' : undefined}
      style={
        exit.inline && { top: exit.inline.top, height: exit.inline.height }
      }
      aria-hidden="true"
    >
      {!exit.inline && <div className={styles.desk} />}
      <div className={styles.camera}>
        <div
          className={styles.book}
          data-exit-book=""
          data-exit-from-back={exit.fromBack || undefined}
        >
          {!exit.fromBack && (
            <div className={styles.stack}>
              <div className={styles.paper} />
              <div className={styles.contact} />
            </div>
          )}
          <div className={styles.hinge}>
            <div className={styles.edge} />
            <div className={styles.inside}>
              {exit.fromBack ? (
                <StoryBackCover />
              ) : exit.picture ? (
                <figure className={styles.print}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={exit.picture} alt="" />
                </figure>
              ) : null}
            </div>
            <div className={styles.outside}>
              <StoryAlbumCover
                title={title}
                cover={cover}
                className={styles.front}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
