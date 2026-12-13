'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import {
  getBoardwalkTransform,
  getReunionFraming,
  getReunionProfile,
} from './reunionFraming';
import styles from './StoryReunionStage.module.css';
import {
  type StoryCompositionScene,
  getCompositionPose,
} from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import {
  type ReunionFrame,
  reunionFilmShots,
} from '@/components/our-story/reunionFilm';

type StoryReunionStageProps = {
  scene: StoryCompositionScene;
  shot: NonNullable<ReturnType<typeof reunionFilmShots.get>>;
  playback: StoryPlayback;
  reducedMotion: boolean;
  inspectedPhotoId?: string;
  hold: boolean;
  resolveLocalImage?: StoryImageResolver;
};

// Preserve the aperture even when a derivative is unavailable.
const ratios: Record<string, number> = {
  'a02-snow': 1500 / 1113,
  'a02-forehead': 489 / 1000,
  'a02-hearts': 489 / 1000,
  'a02-pizza': 1000 / 489,
  'a02-prom': 0.56,
  'a03-prom-hands': 767 / 960,
  'a03-prom-rail': 0.8,
  'a03-prom-portrait': 1198 / 1500,
  'a03-devin-lookout': 16 / 9,
  'a03-devin-ridge': 4 / 3,
  'a03-devin-trail': 4 / 3,
};

export function StoryReunionStage({
  scene,
  shot,
  playback,
  reducedMotion,
  inspectedPhotoId,
  hold,
  resolveLocalImage,
}: StoryReunionStageProps) {
  const field = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const [size, setSize] = useState({
    width: 0,
    height: 0,
    fullHeight: 0,
    short: false,
  });
  const { interval } = scene;

  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    const shortView = window.matchMedia?.(
      '(orientation: landscape) and (max-height: 480px)',
    );
    function measure() {
      if (!element) return;
      const { width, height, top } = element.getBoundingClientRect();
      const fullHeight =
        (element.parentElement?.getBoundingClientRect().bottom ?? top) - top;
      const short = shortView?.matches ?? false;
      setSize((previous) =>
        previous.width === width &&
        previous.height === height &&
        previous.fullHeight === fullHeight &&
        previous.short === short
          ? previous
          : { width, height, fullHeight, short },
      );
    }
    measure();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : undefined;
    observer?.observe(element);
    shortView?.addEventListener('change', measure);
    return () => {
      observer?.disconnect();
      shortView?.removeEventListener('change', measure);
    };
  }, []);

  const profile = getReunionProfile(
    shot.startMs === 0 ? { width: size.width, height: size.fullHeight } : size,
    size.short,
  );

  useLayoutEffect(() => {
    const boardwalk = field.current?.querySelector<HTMLImageElement>(
      '[data-asset="a03-devin-boardwalk"] img',
    );
    const subtitle = caption.current;
    function apply() {
      const frame = playback.getFrame();
      if (!hold && frame?.interval !== interval) return;
      const position = hold
        ? interval.endMs
        : (frame?.positionMs ?? interval.startMs);
      if (boardwalk) {
        const transform = getBoardwalkTransform(
          shot.startMs + position - interval.startMs,
          profile,
          reducedMotion || !!inspectedPhotoId,
        );
        if (boardwalk.style.transform !== transform)
          boardwalk.style.transform = transform;
      }
      if (subtitle) {
        const pose = getCompositionPose(scene, position, reducedMotion);
        const opacity = String(inspectedPhotoId ? 1 : pose.caption);
        if (subtitle.style.opacity !== opacity) {
          subtitle.style.opacity = opacity;
          subtitle.style.visibility = opacity === '0' ? 'hidden' : 'visible';
        }
      }
    }
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
    };
  }, [
    hold,
    inspectedPhotoId,
    interval,
    playback,
    profile,
    reducedMotion,
    scene,
    shot,
    size,
  ]);

  function getPrint(id: string, frame: ReunionFrame) {
    const print = scene.prints.find(({ assetId }) => assetId === id);
    if (!print) throw new Error(`Missing reunion print: ${id}`);
    const image = resolveLocalImage?.(id);
    return { id, frame, asset: print.asset, image, ratio: ratios[id] ?? 0.75 };
  }

  const primary = getPrint(
    inspectedPhotoId ?? shot.primary[0],
    shot.primary[1],
  );
  const carry = shot.carry && getPrint(...shot.carry);
  const boxes = getReunionFraming(
    size,
    profile,
    primary,
    carry,
    !!inspectedPhotoId,
  );
  const prints = [{ print: primary, box: boxes.primary }];
  if (carry && boxes.carry) prints.push({ print: carry, box: boxes.carry });

  return (
    <article
      className={styles.stage}
      data-story-reunion-stage=""
      data-story-page={interval.pageId}
      data-beat={interval.id}
      data-framing={profile}
      data-matte={
        shot.startMs < 7000
          ? 'snow'
          : shot.startMs < 37400
            ? 'paper'
            : 'charcoal'
      }
      data-caption={
        scene.caption ? (shot.startMs === 0 ? 'april' : 'rail') : undefined
      }
    >
      <h2 className={styles.title}>{scene.chapterTitle}</h2>
      <div className={styles.field} ref={field}>
        {prints.map(({ print: { id, asset, image }, box }) => (
          <figure
            className={styles.print}
            key={id}
            data-asset={id}
            data-inspected={inspectedPhotoId === id || undefined}
            style={{
              left: box.x,
              top: box.y,
              width: box.width,
              height: box.height,
            }}
          >
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={image.src}
                src={image.src}
                alt={asset.description}
                width={image.width}
                height={image.height}
                decoding="sync"
                onLoad={(event) => {
                  event.currentTarget.dataset.ready = '';
                }}
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            )}
            <span className={styles.placeholder}>
              {'placeholderLabel' in asset
                ? asset.placeholderLabel
                : 'Архивната снимка не е налична'}
            </span>
          </figure>
        ))}
      </div>
      {scene.caption && (
        <p className={styles.caption} ref={caption}>
          {scene.caption}
        </p>
      )}
    </article>
  );
}
