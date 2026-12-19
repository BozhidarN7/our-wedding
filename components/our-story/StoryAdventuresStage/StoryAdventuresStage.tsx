'use client';

import {
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { captionOpacity, frames, pose } from './adventuresPose';
import styles from './StoryAdventuresStage.module.css';
import {
  adventuresFilmShots,
  getAdventuresShotIndex,
  layersFor,
  reflections,
} from '@/components/our-story/adventuresFilm';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAsset,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export type StoryAdventuresStageProps = {
  scene: StoryCompositionScene;
  assets: readonly StoryAsset[];
  playback: StoryPlayback;
  startMs: number;
  reducedMotion: boolean;
  inspecting: boolean;
  resolveLocalImage?: StoryImageResolver;
};

export function StoryAdventuresStage({
  scene,
  assets,
  playback,
  startMs,
  reducedMotion,
  inspecting,
  resolveLocalImage,
}: StoryAdventuresStageProps) {
  const glow = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const position = () => (playback.getFrame()?.positionMs ?? startMs) - startMs;
  const membership = () => Math.max(0, getAdventuresShotIndex(position()));
  const index = useSyncExternalStore(
    playback.subscribeFrame,
    membership,
    membership,
  );
  const shot = adventuresFilmShots[index];
  const still = reducedMotion || inspecting;
  const prints = layersFor(shot, still);
  const cue = !inspecting && shot.cue;
  // Hold the light source steady as the foreground prints cross.
  const lightSource =
    shot.group === 'peaks'
      ? 'a03-malyovitsa'
      : adventuresFilmShots.find((s) => s.group === shot.group)!.assetId;
  const atmosphere = resolveLocalImage?.(lightSource);
  useLayoutEffect(() => {
    const picture = field.current;
    if (!picture) return;
    const layers = layersFor(shot, still);
    const group = adventuresFilmShots.filter((s) => s.group === shot.group);
    const from = group[0].startMs;
    const to = group.at(-1)!.endMs;
    const nodes = picture.querySelectorAll('figure');
    const apply = () => {
      const at = (playback.getFrame()?.positionMs ?? startMs) - startMs;
      if (glow.current)
        glow.current.style.opacity = String(
          0.37 *
            (still
              ? 1
              : Math.max(0, Math.min(1, (at - from) / 480, (to - at) / 480))),
        );
      nodes.forEach((node, i) => {
        const { x, y, scale, opacity, zoom, angle } = pose(
          at,
          layers[i],
          still,
          shot,
        );
        node.style.transform = `translate(-50%,-50%) translate(${x}cqw,${y}cqh) scale(${scale}) rotate(${angle}deg)`;
        node.style.opacity = String(opacity);
        node.style.setProperty('--zoom', String(zoom));
      });
      if (caption.current)
        caption.current.style.opacity = String(captionOpacity(at, shot, still));
    };
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
    };
  }, [playback, shot, startMs, still]);
  return (
    <article
      className={styles.stage}
      lang="bg"
      data-story-adventures-stage=""
      data-story-optical-stage=""
      data-story-page={scene.interval.pageId}
      data-beat={shot.id}
      data-group={shot.group}
      data-shot={shot.id}
      data-cue={cue || undefined}
      data-inspecting={inspecting || undefined}
    >
      {atmosphere && !inspecting && (
        <div
          ref={glow}
          className={styles.glow}
          style={{ backgroundImage: `url("${atmosphere.src}")` }}
        />
      )}
      <h2 className={styles.title}>{scene.chapterTitle}</h2>
      <div className={styles.field} ref={field}>
        {prints.map((layer) => {
          const { assetId } = layer;
          const role = shot === layer ? 'primary' : 'carry';
          const [[x, y, width, height], [mx, my, mw, mh]] = frames(
            layer,
            still,
          );
          const asset = assets.find(({ id }) => id === assetId);
          if (!asset || asset.kind === 'audio')
            throw new Error(`Missing Adventures print: ${assetId}`);
          const image = resolveLocalImage?.(assetId);
          const ratio = image
            ? image.width / image.height
            : width >= 77
              ? 16 / 9
              : 3 / 4;
          return (
            <figure
              key={assetId}
              className={styles.print}
              data-asset={assetId}
              data-role={role}
              data-wide={ratio >= 1 || undefined}
              data-inspected={inspecting || undefined}
              data-paper-target=""
              data-outgoing={layer.group !== shot.group || undefined}
              aria-hidden={role !== 'primary' || undefined}
              style={
                {
                  '--desktop-x': x,
                  '--desktop-y': y,
                  '--desktop-w': width,
                  '--desktop-h': height,
                  '--ratio': ratio,
                  '--mx': mx,
                  '--my': my,
                  '--mw': mw,
                  '--mh': mh,
                } as CSSProperties
              }
            >
              {image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={image.src}
                  src={image.src}
                  alt={asset.description}
                  width={image.width}
                  height={image.height}
                  decoding="async"
                  onError={({ currentTarget }) => {
                    currentTarget.hidden = true;
                  }}
                />
              )}
              <span className={styles.placeholder}>
                {'placeholderLabel' in asset
                  ? asset.placeholderLabel
                  : 'Архивната снимка не е налична'}
              </span>
            </figure>
          );
        })}
      </div>
      {cue && (
        <p className={styles.caption} ref={caption}>
          {reflections[cue]}
        </p>
      )}
    </article>
  );
}
