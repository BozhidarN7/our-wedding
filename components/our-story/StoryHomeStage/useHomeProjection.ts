import { type RefObject, useLayoutEffect } from 'react';
import { homePose } from '@/components/our-story/homeFilm';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export function useHomeProjection(
  root: RefObject<HTMLElement | null>,
  playback: StoryPlayback,
  id: string,
  startMs: number,
  reducedMotion: boolean,
  selected?: string,
) {
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const shell = node.closest<HTMLElement>('[data-story-opening]');
    const line = node.querySelector<HTMLElement>(':scope > p');
    const time = node.querySelector('time');
    function show(el: HTMLElement | null, alpha: number) {
      if (!el || el.style.opacity === String(alpha)) return;
      el.style.visibility = alpha ? 'visible' : 'hidden';
      el.style.opacity = String(alpha);
    }
    function apply() {
      if (!node) return;
      const pose = homePose(
        id,
        (playback.getFrame()?.positionMs ?? startMs) - startMs,
        reducedMotion,
      );
      const paper = selected ? 0 : pose.paper;
      const angle = selected ? 0 : pose.angle;

      const desk = Math.min(1, Math.max(0, (paper - 0.12) / 0.74));
      if (
        shell &&
        shell.style.getPropertyValue('--album-return') !== String(desk)
      ) {
        shell.style.setProperty('--album-return', String(desk));
        shell.toggleAttribute('data-album-light', desk >= 0.55);
      }
      const props = {
        '--paper': paper,
        '--turn': angle + 'deg',
        '--shade': Math.sin((angle * Math.PI) / 180) * 0.22,
        '--witness': 'witness' in pose ? pose.witness : 0,
        '--door': 'doorway' in pose ? pose.doorway : 1,
        '--blue': 'blue' in pose ? pose.blue : 1,
      };
      for (const [key, value] of Object.entries(props)) {
        if (node.style.getPropertyValue(key) !== String(value))
          node.style.setProperty(key, String(value));
      }
      show(line, selected ? 1 : pose.line);
      show(time, !selected && 'date' in pose ? (pose.date ?? 1) : 1);
    }
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      shell?.style.removeProperty('--album-return');
      shell?.removeAttribute('data-album-light');
      unsubscribe();
    };
  }, [root, id, startMs, playback, reducedMotion, selected]);
}
