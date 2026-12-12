'use client';

import { gsap } from 'gsap';
import {
  type CSSProperties,
  type ReactNode,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from 'react';
import styles from './StoryPageTurn.module.css';

type StoryPageTurnProps = {
  left: ReactNode;
  right: ReactNode;
  single?: boolean;
  destination: {
    direction: 'forward' | 'backward';
    left: ReactNode;
    right: ReactNode;
    lifting: ReactNode;
  } | null;
  turned: number;
  remaining: number;
  onFinish: () => void;
};

const turnSeconds = 0.7;

function stackDepth(leaves: number, total: number) {
  return `${leaves * Math.min(3.5, 16 / Math.max(1, total))}px`;
}

export function StoryPageTurn({
  left,
  right,
  single = false,
  destination,
  turned,
  remaining,
  onFinish,
}: StoryPageTurnProps) {
  const direction = destination?.direction;
  const sheet = useRef<HTMLDivElement>(null);
  const leftStack = useRef<HTMLDivElement>(null);
  const rightStack = useRef<HTMLDivElement>(null);
  const cast = useRef<HTMLDivElement>(null);
  const finish = useEffectEvent(onFinish);

  useLayoutEffect(() => {
    if (
      !direction ||
      !sheet.current ||
      !cast.current ||
      !leftStack.current ||
      !rightStack.current
    )
      return;

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!motion || motion.matches) {
      finish();
      return;
    }

    const forward = direction === 'forward';
    const leaf = sheet.current;
    const shadow = cast.current;
    const leavingStack = forward ? rightStack.current : leftStack.current;
    const receivingStack = forward ? leftStack.current : rightStack.current;
    const leaving = forward ? remaining : turned;
    const receiving = forward ? turned : remaining;
    const total = turned + remaining;
    const shades = leaf.querySelectorAll('[data-paper-shade]');
    const timeline = gsap.timeline({
      paused: true,
      onComplete: () => finish(),
    });

    timeline
      .fromTo(
        leaf,
        { rotationY: single || forward ? 0 : -180 },
        {
          rotationY: single ? (forward ? -90 : 90) : forward ? -180 : 0,
          duration: turnSeconds,
          ease: 'power1.inOut',
          force3D: false,
        },
        0,
      )
      .to(shadow, { opacity: 0.8, duration: 0.32, ease: 'sine.out' }, 0)
      .to(shadow, { opacity: 0, duration: 0.38, ease: 'sine.inOut' }, 0.32)
      .to(shades, { opacity: 0.65, duration: 0.35, ease: 'sine.inOut' }, 0)
      .to(shades, { opacity: 0, duration: 0.35, ease: 'sine.inOut' }, 0.35)
      .fromTo(
        leavingStack,
        { '--turn-depth': stackDepth(leaving, total) },
        {
          '--turn-depth': stackDepth(leaving - 1, total),
          duration: 0.16,
          ease: 'sine.inOut',
        },
        0,
      )
      .fromTo(
        receivingStack,
        { '--turn-depth': stackDepth(receiving, total) },
        {
          '--turn-depth': stackDepth(receiving + 1, total),
          duration: 0.16,
          ease: 'sine.inOut',
        },
        0.54,
      );

    function handleMotionChange(event: MediaQueryListEvent) {
      if (event.matches) {
        timeline.pause();
        finish();
      }
    }

    motion.addEventListener('change', handleMotionChange);
    timeline.play(0);
    return () => {
      motion.removeEventListener('change', handleMotionChange);
      timeline.revert();
    };
  }, [direction, single, turned, remaining]);

  const forward = direction === 'forward';

  return (
    <div
      className={styles.stage}
      data-page-turn-stage
      data-page-turn={direction}
      data-single={single || undefined}
    >
      <div
        className={`${styles.stack} ${styles.leftStack}`}
        aria-hidden="true"
        data-paper-stack="left"
        data-leaves={turned}
        style={
          {
            '--stack-depth': stackDepth(turned, turned + remaining),
          } as CSSProperties
        }
        ref={leftStack}
      />
      <div
        className={`${styles.stack} ${styles.rightStack}`}
        aria-hidden="true"
        data-paper-stack="right"
        data-leaves={remaining}
        style={
          {
            '--stack-depth': stackDepth(remaining, turned + remaining),
          } as CSSProperties
        }
        ref={rightStack}
      />
      {!single && (
        <div
          className={`${styles.paper} ${styles.current}`}
          data-book-side="left"
        >
          {left}
        </div>
      )}
      <div
        className={`${styles.paper} ${styles.current}`}
        data-book-side="right"
      >
        {right}
      </div>
      {destination && (
        <>
          <div
            className={`${styles.paper} ${styles.underleaf}`}
            data-book-side={single || forward ? 'right' : 'left'}
            aria-hidden="true"
          >
            {single || forward ? destination.right : destination.left}
          </div>
          <div className={styles.cast} aria-hidden="true" ref={cast} />
          <div className={styles.sheet} aria-hidden="true" ref={sheet}>
            <div
              className={`${styles.paper} ${styles.face}`}
              data-book-side="right"
            >
              {single || forward ? destination.lifting : destination.right}
              <div className={styles.shade} data-paper-shade />
            </div>
            {!single && (
              <div
                className={`${styles.paper} ${styles.face} ${styles.back}`}
                data-book-side="left"
              >
                {forward ? destination.left : destination.lifting}
                <div className={styles.shade} data-paper-shade />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
