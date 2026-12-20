'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { printPose, snowPose } from './reunionFraming';
import styles from './StoryReunionStage.module.css';
import {
  type StoryCompositionScene,
  getCompositionPose,
} from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import { devin, reunionFilmShots } from '@/components/our-story/reunionFilm';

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

const fullHeight = new Set([
  'a03-prom-rail',
  'a03-prom-portrait',
  'a03-prom-hands',
  'a03-devin-kiss',
  'a03-devin-tree',
  'a03-devin-lookout',
  'a03-devin-gorge',
  'a03-devin-valley',
  'a02-devin-platform',
]);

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
  const title = useRef<HTMLHeadingElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const { interval } = scene;
  const still = reducedMotion || !!inspectedPhotoId;
  const prints = scene.prints.filter(
    (p) =>
      p.assetId === (inspectedPhotoId ?? shot.primary) ||
      (!still && !hold && shot.carry.includes(p.assetId)),
  );

  useLayoutEffect(() => {
    const root = field.current;
    if (!root) return;
    const heading = title.current;
    const line = caption.current;
    const layers = Array.from(root.querySelectorAll('figure'), (node) => ({
      node,
      id: node.dataset.asset!,
      img: node.querySelector('img'),
    }));
    let aspect = root.clientWidth / (root.clientHeight || 1);
    function apply() {
      const frame = playback.getFrame();
      if (!hold && frame?.interval !== interval) return;
      const position = hold
        ? interval.endMs
        : (frame?.positionMs ?? interval.startMs);
      const t = (shot.startMs + position - interval.startMs) / 1000;
      for (const { node, id, img } of layers) {
        const pose = printPose(id, t, aspect, still);
        const moving = node.firstElementChild as HTMLElement;
        moving.style.transform = pose.transform;
        moving.style.clipPath = pose.clip;
        moving.style.filter = pose.focus;
        node.style.opacity = String(pose.opacity);
        node.style.visibility = pose.opacity ? 'visible' : 'hidden';
        if (img) img.style.transform = pose.camera;
        if (id === 'a02-snow' && heading) {
          const { gap, title, reveal } = snowPose(t);
          node.toggleAttribute('data-split', !still && gap > 0);
          node.style.setProperty('--gap', String(gap));
          heading.style.opacity = String(still ? 1 : title);
          heading.style.clipPath = still
            ? 'none'
            : `inset(0 ${50 * (1 - reveal)}%)`;
          heading.style.transform = still
            ? 'none'
            : `translateY(${(1 - reveal) * 0.3}em)`;
        }
      }
      if (line) {
        const alpha = inspectedPhotoId
          ? 1
          : getCompositionPose(scene, position, reducedMotion).caption;
        line.style.opacity = String(alpha);
        line.style.visibility = alpha ? 'visible' : 'hidden';
      }
    }
    apply();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(([entry]) => {
            aspect = entry.contentRect.width / (entry.contentRect.height || 1);
            apply();
          });
    observer?.observe(root);
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
      observer?.disconnect();
    };
  }, [
    hold,
    inspectedPhotoId,
    interval,
    playback,
    reducedMotion,
    scene,
    shot,
    still,
    resolveLocalImage,
  ]);

  return (
    <article
      className={styles.stage}
      data-story-reunion-stage=""
      data-story-page={interval.pageId}
      data-beat={interval.id}
      data-nature={scene.caption === devin || undefined}
    >
      <h2 key={interval.id} className={styles.title} ref={title}>
        {scene.chapterTitle}
      </h2>
      <div className={styles.field} ref={field}>
        {prints.map(({ assetId: id, asset }) => {
          const image = resolveLocalImage?.(id);
          const snow = id === 'a02-snow';
          const platform = id === 'a02-devin-platform';
          const height = snow ? 64 : fullHeight.has(id) ? 94 : 78;
          return (
            <figure
              className={styles.print}
              key={id}
              data-asset={id}
              data-paper-target={platform || snow || undefined}
              data-inspected={inspectedPhotoId === id || undefined}
              style={
                {
                  '--ratio': image
                    ? image.width / image.height
                    : (ratios[id] ?? 0.75),
                  '--limit': height + 'cqh',
                  zIndex: id === shot.primary ? 2 : 1,
                } as CSSProperties
              }
            >
              <div className={styles.exposure}>
                {image && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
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
                    {snow && !still && (
                      <div
                        aria-hidden="true"
                        className={styles.panels}
                        style={{ backgroundImage: `url("${image.src}")` }}
                      />
                    )}
                  </>
                )}
                <span className={styles.placeholder}>
                  {'placeholderLabel' in asset
                    ? asset.placeholderLabel
                    : 'Архивната снимка не е налична'}
                </span>
              </div>
            </figure>
          );
        })}
      </div>
      {scene.caption && (
        <p className={styles.caption} ref={caption}>
          {scene.caption}
        </p>
      )}
    </article>
  );
}
