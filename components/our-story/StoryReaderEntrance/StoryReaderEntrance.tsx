'use client';

import { gsap } from 'gsap';
import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import styles from './StoryReaderEntrance.module.css';
import hingeStyles from '@/components/our-story/coverHinge.module.css';
import type { StoryAlbum } from '@/components/our-story/content';
import {
  addCoverHinge,
  coverLandingStart,
} from '@/components/our-story/coverHinge';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function getReaderCoverBounds(trigger: HTMLElement) {
  const motion = window.matchMedia?.(reducedMotion);
  if (!motion || motion.matches) return undefined;
  if (
    typeof CSS !== 'undefined' &&
    !CSS.supports('transform-style', 'preserve-3d')
  )
    return undefined;
  const cover = trigger
    .closest('main')
    ?.querySelector<HTMLElement>('[data-story-album-cover]');
  if (!cover?.offsetWidth || !cover.offsetHeight) return undefined;
  const bounds = cover.getBoundingClientRect();
  return new DOMRectReadOnly(
    bounds.left + (bounds.width - cover.offsetWidth) / 2,
    bounds.top + (bounds.height - cover.offsetHeight) / 2,
    cover.offsetWidth,
    cover.offsetHeight,
  );
}

type StoryReaderEntranceProps = Pick<StoryAlbum, 'title' | 'cover'> & {
  from: DOMRectReadOnly;
  single: boolean;
  onFinish: () => void;
};

export function StoryReaderEntrance({
  from,
  title,
  cover,
  single,
  onFinish,
}: StoryReaderEntranceProps) {
  const perspective = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const finish = useEffectEvent(onFinish);

  useLayoutEffect(() => {
    const frame = perspective.current;
    const leaf = sheet.current;
    const book = frame?.parentElement;
    const paper = book?.querySelector<HTMLElement>('[data-book-side="right"]');
    const motion = window.matchMedia?.(reducedMotion);
    if (
      !frame ||
      !leaf ||
      !front.current ||
      !book ||
      !paper ||
      !motion ||
      motion.matches
    ) {
      finish();
      return;
    }

    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
    const box = book.getBoundingClientRect();
    const page = paper.getBoundingClientRect();
    if (!page.width || !page.height) {
      finish();
      return;
    }
    const shortLandscape =
      window.innerHeight <= 480 && window.innerWidth > window.innerHeight;
    const masthead = book.closest('main')?.querySelector('header');
    const topInset = shortLandscape
      ? (masthead?.getBoundingClientRect().bottom ?? 0) + 24
      : 12;
    const foldScale = Math.min(
      single ? 0.52 : 1,
      (window.innerWidth - 24) / (page.width * 2),
      (window.innerHeight * (shortLandscape ? 0.64 : 0.72)) / page.height,
    );
    const centerY = Math.max(
      (page.height * foldScale) / 2 + topInset,
      Math.min(from.top + from.height / 2, window.innerHeight * 0.7),
    );
    const entryScale = shortLandscape
      ? Math.min(1, (window.innerHeight * 0.64) / from.height)
      : 1;
    const initialX = from.left + (from.width * (1 - entryScale)) / 2;
    const initialY = shortLandscape ? Math.max(topInset, from.top) : from.top;
    const scaleX = from.width / page.width;
    const scaleY = from.height / page.height;
    const pageX = page.left - box.left;
    const pageY = page.top - box.top;

    const timeline = addCoverHinge(
      gsap.timeline({ paused: true, onComplete: () => finish() }),
      book,
      leaf,
    );
    timeline
      .set(
        front.current,
        { transformOrigin: 'top left', scaleX: 1 / scaleX, scaleY: 1 / scaleY },
        0,
      )
      .fromTo(
        book,
        {
          transformOrigin: 'top left',
          x: initialX - box.left - pageX * scaleX * entryScale,
          y: initialY - box.top - pageY * scaleY * entryScale,
          scaleX: scaleX * entryScale,
          scaleY: scaleY * entryScale,
          '--reading-left-mask': single ? '0%' : '50%',
        },
        {
          x: window.innerWidth / 2 - box.left - pageX * foldScale,
          y: centerY - box.top - (pageY + page.height / 2) * foldScale,
          scaleX: foldScale,
          scaleY: foldScale,
          '--reading-left-mask': '0%',
          duration: 0.42,
          ease: 'sine.inOut',
        },
        0.02,
      )
      .set(book, { '--reading-paper': 'visible' }, 0.035)
      .to(
        book,
        { x: 0, y: 0, scale: 1, duration: 0.25, ease: 'sine.inOut' },
        0.75,
      )
      .fromTo(
        book,
        { '--reading-left-page': 0 },
        { '--reading-left-page': 1, duration: 0.23, ease: 'sine.inOut' },
        0.71,
      )
      .to(
        frame,
        { opacity: 0, duration: 0.11, ease: 'sine.inOut' },
        coverLandingStart,
      )
      .fromTo(
        book,
        { '--reading-binding': 0 },
        { '--reading-binding': 1, duration: 0.24, ease: 'sine.out' },
        0.76,
      );
    if (book.nextElementSibling) {
      timeline.fromTo(
        book.nextElementSibling,
        { opacity: 0 },
        { opacity: 1, duration: 0.2, ease: 'sine.out' },
        0.8,
      );
    }

    function settle() {
      timeline.pause();
      finish();
    }

    function handleMotion(event: MediaQueryListEvent) {
      if (event.matches) settle();
    }

    motion.addEventListener('change', handleMotion);
    window.addEventListener('resize', settle);
    timeline.timeScale(1 / 1.4).play();
    return () => {
      window.removeEventListener('resize', settle);
      motion.removeEventListener('change', handleMotion);
      timeline.revert();
    };
  }, [from, single]);

  return (
    <div ref={perspective} className={styles.perspective} aria-hidden="true">
      <div
        ref={sheet}
        className={`${styles.sheet} ${hingeStyles.board}`}
        data-reader-cover-sheet=""
      >
        <div className={`${styles.face} ${hingeStyles.outer}`}>
          <div
            ref={front}
            className={styles.artwork}
            style={{ width: from.width, height: from.height }}
          >
            <StoryAlbumCover
              title={title}
              cover={cover}
              className={styles.cover}
            />
          </div>
        </div>
        <div
          className={`${styles.face} ${styles.inside} ${hingeStyles.lining}`}
        />
      </div>
    </div>
  );
}
