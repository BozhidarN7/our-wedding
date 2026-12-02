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
import { type StoryProfile, wideStoryQuery } from './storyTimeline';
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

function motionAvailability() {
  if (window.matchMedia(reducedMotionQuery).matches) return 'reduced-motion';
  if (
    getConnection()?.saveData ||
    typeof IntersectionObserver === 'undefined' ||
    typeof ResizeObserver === 'undefined'
  ) {
    return 'unavailable';
  }
  return document.hidden ? 'suspended' : 'allowed';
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
  element: HTMLElement;
  scope: HTMLElement;
};

function PreviewFrame({
  target,
  profile,
  asset,
  entrance,
  onClasp,
  onFailure,
}: {
  target: MotionTarget;
  profile: StoryProfile;
  asset: React.RefObject<SceneAsset | null>;
  entrance: React.RefObject<number | null>;
  onClasp: () => void;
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
          profile={profile}
          asset={asset}
          entrance={entrance}
          onClasp={onClasp}
          onFailure={onFailure}
          onFrame={onFrame}
        />
      </SceneBoundary>
    </div>,
    target.element,
  );
}

export function CoupleMotion({ className, children }: CoupleMotionProps) {
  const availability = useSyncExternalStore(
    subscribeToEligibility,
    motionAvailability,
    () => 'checking',
  );
  const profile = useSyncExternalStore(subscribeToLayout, isWide, () => false)
    ? 'wide'
    : 'compact';
  const [failed, setFailed] = useState(false);
  const [clasped, setClasped] = useState(false);
  const [target, setTarget] = useState<MotionTarget | null>(null);
  const [story, setStory] = useState<HTMLDivElement | null>(null);
  const asset = useRef<SceneAsset | null>(null);
  const entrance = useRef<number | null>(null);
  const handleClasp = useCallback(() => setClasped(true), []);
  const handleFailure = useCallback(() => setFailed(true), []);
  const unavailable =
    availability === 'reduced-motion'
      ? availability
      : (failed || availability === 'unavailable') && 'fallback';
  const eligible = availability === 'allowed' && !failed;

  useEffect(
    () => () => {
      asset.current?.dispose();
      asset.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!story || !eligible || target?.scope === story) return;
    const element = story.querySelector<HTMLElement>('[data-couple-stage]');
    if (!element) return;
    let settled = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        // A restored scroll position can already be below the story.
        if (
          settled ||
          (!entry.isIntersecting && entry.boundingClientRect.bottom > 0)
        )
          return;
        settled = true;
        setTarget({ element, scope: story });
        near.disconnect();
      },
      { rootMargin: '200px' },
    );
    near.observe(story);
    return () => {
      settled = true;
      near.disconnect();
    };
  }, [eligible, story, target]);

  return (
    <div
      className={className}
      data-couple-clasped={clasped || undefined}
      data-couple-unavailable={unavailable || undefined}
      ref={setStory}
    >
      {children}
      {eligible && target && target.scope === story && (
        <PreviewFrame
          key={profile}
          target={target}
          profile={profile}
          asset={asset}
          entrance={entrance}
          onClasp={handleClasp}
          onFailure={handleFailure}
        />
      )}
    </div>
  );
}
