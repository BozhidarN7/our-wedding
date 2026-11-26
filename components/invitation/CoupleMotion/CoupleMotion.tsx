'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './CoupleMotion.module.css';
import { selectMotionSlot, wideStoryQuery } from './storyTimeline';
import type { SlotName } from './storyTimeline';
import type { SceneAsset } from '@/components/invitation/CoupleScene';

const CoupleScene = dynamic(
  () =>
    import('@/components/invitation/CoupleScene').then(
      (module) => module.CoupleScene,
    ),
  { ssr: false },
);

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const firstFrameBudget = 8000;

type CoupleMotionProps = {
  className?: string;
  children: ReactNode;
};

function isWide() {
  return window.matchMedia(wideStoryQuery).matches;
}

function subscribeToLayout(onChange: () => void) {
  const layout = window.matchMedia(wideStoryQuery);
  layout.addEventListener('change', onChange);
  return () => layout.removeEventListener('change', onChange);
}

function getConnection() {
  return (
    navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean };
    }
  ).connection;
}

function subscribeToEligibility(onChange: () => void) {
  const motion = window.matchMedia(reducedMotionQuery);
  const connection = getConnection();
  motion.addEventListener('change', onChange);
  connection?.addEventListener('change', onChange);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    motion.removeEventListener('change', onChange);
    connection?.removeEventListener('change', onChange);
    document.removeEventListener('visibilitychange', onChange);
  };
}

function canShowMotion() {
  return (
    !document.hidden &&
    !window.matchMedia(reducedMotionQuery).matches &&
    !getConnection()?.saveData
  );
}

class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type MotionTarget = {
  slot: SlotName;
  element: HTMLElement;
  scope: HTMLElement;
};

function PreviewFrame({
  target,
  asset,
  entrance,
  onFailure,
}: {
  target: MotionTarget;
  asset: React.RefObject<SceneAsset | null>;
  entrance: React.RefObject<number | null>;
  onFailure: () => void;
}) {
  const [ready, setReady] = useState(false);
  const onFrame = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (ready) return;
    const timeout = window.setTimeout(onFailure, firstFrameBudget);
    return () => window.clearTimeout(timeout);
  }, [onFailure, ready]);

  return createPortal(
    <div className={styles.scene} data-frame={ready ? 'ready' : 'pending'}>
      <SceneBoundary onFailure={onFailure}>
        <CoupleScene
          {...target}
          asset={asset}
          entrance={entrance}
          onFailure={onFailure}
          onFrame={onFrame}
        />
      </SceneBoundary>
    </div>,
    target.element,
  );
}

export function CoupleMotion({ className, children }: CoupleMotionProps) {
  const allowed = useSyncExternalStore(
    subscribeToEligibility,
    canShowMotion,
    () => false,
  );
  const wide = useSyncExternalStore(subscribeToLayout, isWide, () => false);
  const [failed, setFailed] = useState(false);
  const [target, setTarget] = useState<MotionTarget | null>(null);
  const [story, setStory] = useState<HTMLDivElement | null>(null);
  const asset = useRef<SceneAsset | null>(null);
  const entrance = useRef<number | null>(null);
  const handleFailure = useCallback(() => setFailed(true), []);
  const eligible = allowed && !failed;

  useEffect(
    () => () => {
      asset.current?.dispose();
      asset.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!story || !eligible || !('IntersectionObserver' in window)) return;
    let cancelled = false;
    let current: MotionTarget | null = null;
    const slots = [...story.querySelectorAll<HTMLElement>('[data-couple-slot]')]
      .filter((element) => (element.dataset.coupleSlot === 'wide') === wide)
      .map((element) => {
        const image = element.querySelector('img');
        return {
          slot: {
            slot: element.dataset.coupleSlot as SlotName,
            element,
            scope: story,
          },
          image,
          decoding: false,
          ready: !image,
          near: false,
          visible: 0,
        };
      });

    function select() {
      if (cancelled) return;
      const next = selectMotionSlot(slots, current);
      if (next === current) return;
      current = next;
      setTarget(next);
    }

    const near = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const slot = slots.find(({ slot }) => slot.element === entry.target);
          if (!slot) continue;
          slot.near = entry.isIntersecting;
          if (slot.near && !slot.decoding && slot.image?.decode) {
            slot.decoding = true;
            void slot.image.decode().then(
              () => {
                slot.ready = true;
                select();
              },
              () => {},
            );
          }
        }
        select();
      },
      { rootMargin: '200px' },
    );
    const visible = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const slot = slots.find(({ slot }) => slot.element === entry.target);
          if (slot) slot.visible = entry.intersectionRatio;
        }
        select();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const { slot } of slots) {
      near.observe(slot.element);
      visible.observe(slot.element);
    }
    return () => {
      cancelled = true;
      near.disconnect();
      visible.disconnect();
      setTarget(null);
    };
  }, [eligible, story, wide]);

  return (
    <div className={className} ref={setStory}>
      {children}
      {eligible && target && (target.slot === 'wide') === wide && (
        <PreviewFrame
          key={target.slot}
          target={target}
          asset={asset}
          entrance={entrance}
          onFailure={handleFailure}
        />
      )}
    </div>
  );
}
