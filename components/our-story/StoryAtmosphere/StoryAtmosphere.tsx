'use client';

import { useLayoutEffect, useRef } from 'react';
import { sampleLight } from './lighting';
import styles from './StoryAtmosphere.module.css';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type StoryAtmosphereProps = {
  chapterId: string;
  startMs: number;
  playback: StoryPlayback;
  reducedMotion: boolean;
};

export function StoryAtmosphere({
  chapterId,
  startMs,
  playback,
  reducedMotion,
}: StoryAtmosphereProps) {
  const ground = useRef<HTMLDivElement>(null);
  const transition = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const baseLight = ground.current;
    const incomingLight = transition.current;
    if (!baseLight || !incomingLight) return;

    type Cue = NonNullable<ReturnType<typeof sampleLight>>['base'];
    const applied = new Map<HTMLDivElement, Cue>();
    function paint(node: HTMLDivElement, cue: Cue, drift: number) {
      if (applied.get(node) !== cue) {
        node.style.setProperty('--key', cue.key);
        node.style.setProperty('--spill', cue.spill);
        node.style.setProperty('--shadow', cue.shadow);
        node.style.setProperty('--source', cue.source);
        node.style.setProperty('--spread', cue.spread);
        node.style.setProperty('--light-width', cue.spread.split(' ')[0]);
        applied.set(node, cue);
      }
      const offset = (cue.drift * drift).toFixed(2);
      if (node.style.getPropertyValue('--drift') !== offset) {
        node.style.setProperty('--drift', offset);
      }
    }

    function apply() {
      const frame = playback.getFrame();
      if (
        !baseLight ||
        !incomingLight ||
        frame?.interval.chapterId !== chapterId
      )
        return;
      const seconds = Math.max(0, frame.positionMs - startMs) / 1000;
      const still =
        reducedMotion || playback.getSnapshot().status === 'inspecting';
      const light = sampleLight(chapterId, seconds, still);
      if (!light) return;
      paint(baseLight, light.base, light.drift);
      if (light.mix > 0) paint(incomingLight, light.incoming, light.drift);
      const opacity = light.mix.toFixed(3);
      if (incomingLight.style.opacity !== opacity)
        incomingLight.style.opacity = opacity;
    }

    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
    };
  }, [chapterId, playback, reducedMotion, startMs]);

  return (
    <div
      className={styles.environment}
      data-story-atmosphere={chapterId}
      aria-hidden="true"
    >
      <div className={styles.light} ref={ground} />
      <div className={styles.light} ref={transition} />
    </div>
  );
}
