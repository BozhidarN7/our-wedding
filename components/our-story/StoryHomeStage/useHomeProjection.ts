import { type RefObject, useLayoutEffect } from 'react';
import { leafAngle } from '@/components/our-story/travelFilm';
import { homePose } from '@/components/our-story/homeFilm';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export type PaperHandoff = {
  turnId: string;
  incomingAsset: string;
  outgoingAsset: string;
  turnStart: number;
  turnEnd: number;
  arriving: boolean;
};

function ramp(at: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

function sampleHandoff(at: number, handoff: PaperHandoff) {
  const { turnStart, turnEnd, arriving } = handoff;
  return {
    paper: arriving
      ? 1 - ramp(at, turnEnd + 120, turnEnd + 1050)
      : ramp(at, turnStart - 1300, turnStart - 220),
    angle: arriving
      ? 0
      : leafAngle((800 * (at - turnStart)) / (turnEnd - turnStart), false),
    opacity: arriving
      ? 1 - ramp(at, turnEnd + 1050, turnEnd + 1280)
      : ramp(at, turnStart - 1500, turnStart - 1300),
    line: 0,
  };
}

export function useHomeProjection(
  root: RefObject<HTMLElement | null>,
  playback: StoryPlayback,
  id: string,
  startMs: number,
  reducedMotion: boolean,
  selected?: string,
  handoff?: PaperHandoff,
) {
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const shell = node.closest<HTMLElement>('[data-story-opening]');
    const deskNode = node.parentElement;
    const field = node.querySelector<HTMLElement>('[data-handoff-field]');
    const asset = handoff?.arriving
      ? handoff.incomingAsset
      : handoff?.outgoingAsset;
    const nativePrint =
      asset &&
      Array.from(
        deskNode?.querySelectorAll<HTMLElement>(`[data-asset="${asset}"]`) ??
          [],
      ).find((print) => !node.contains(print));
    // The reunion camera moves inside a fixed print. Measure its resting
    // aperture even if the first observed frame is mid-move.
    const nativeImage =
      !nativePrint || nativePrint.hasAttribute('data-paper-target')
        ? null
        : nativePrint.querySelector('img');
    const measure = () => {
      if (!field || !nativePrint) return;
      const frame = field.getBoundingClientRect();
      const bounds = (
        nativeImage && !nativeImage.hidden ? nativeImage : nativePrint
      ).getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      node.style.setProperty(
        '--film-x',
        bounds.x + bounds.width / 2 - frame.x + 'px',
      );
      node.style.setProperty(
        '--film-y',
        bounds.y + bounds.height / 2 - frame.y + 'px',
      );
      node.style.setProperty('--film-w', bounds.width + 'px');
      node.style.setProperty('--film-h', bounds.height + 'px');
    };
    const observer =
      handoff && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : undefined;
    if (nativePrint && field) {
      measure();
      observer?.observe(field);
      observer?.observe(nativePrint);
      if (nativeImage) observer?.observe(nativeImage);
    }
    const line = node.querySelector<HTMLElement>(':scope > p');
    const time = node.querySelector('time');
    function show(el: HTMLElement | null, alpha: number) {
      if (!el || el.style.opacity === String(alpha)) return;
      el.style.visibility = alpha ? 'visible' : 'hidden';
      el.style.opacity = String(alpha);
    }
    function apply() {
      if (!node) return;
      const position = playback.getFrame()?.positionMs ?? startMs;
      const pose = handoff
        ? sampleHandoff(position, handoff)
        : homePose(id, position - startMs, reducedMotion);
      if ('opacity' in pose)
        deskNode?.style.setProperty('--handoff-opacity', String(pose.opacity));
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
        '--settle':
          id === 'c04.alpine-heart' && !selected && !reducedMotion
            ? 1 + 0.045 * (1 - ramp(position - startMs, 0, 3100))
            : 1,
        '--paper': paper,
        '--turn': angle + 'deg',
        '--shade': Math.sin((angle * Math.PI) / 180) * 0.22,
        ...('camera' in pose && pose.camera && !selected
          ? Object.fromEntries(
              Object.entries(pose.camera).map(([name, value]) => [
                '--' + name,
                value,
              ]),
            )
          : {}),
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
      observer?.disconnect();
      if (handoff) deskNode?.style.removeProperty('--handoff-opacity');
      shell?.style.removeProperty('--album-return');
      shell?.removeAttribute('data-album-light');
      unsubscribe();
    };
  }, [root, id, startMs, playback, reducedMotion, selected, handoff]);
}
