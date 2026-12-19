'use client';
import { type CSSProperties, useId, useLayoutEffect, useRef } from 'react';
import styles from './StoryTravelStage.module.css';
import {
  progress,
  readable,
  travelCues,
  travelShots,
} from '@/components/our-story/travelFilm';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAsset,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export type StoryTravelStageProps = {
  scene: StoryCompositionScene;
  assets: readonly StoryAsset[];
  playback: StoryPlayback;
  inspecting: boolean;
  selected?: string;
  reducedMotion: boolean;
  turn?: string;

  resolveLocalImage?: StoryImageResolver;
};

export function StoryTravelStage({
  scene,
  assets,
  playback,
  inspecting,
  selected,
  reducedMotion,
  turn,

  resolveLocalImage,
}: StoryTravelStageProps) {
  const root = useRef<HTMLElement>(null);
  const { id, startMs } = scene.interval;
  const index = travelShots.findIndex((shot) => shot.id === id);
  const shot = travelShots[index];
  const aperture = useId();
  const still = inspecting || reducedMotion;
  const previous = travelShots[index - 1];
  const flight = !still && index === 0;
  const primary = selected ?? shot.assetId;
  const cue = travelCues.find(
    ([from, to]) => from < shot.endMs && to > shot.startMs,
  );
  const caption = inspecting ? scene.caption : cue?.[2];
  const date = inspecting
    ? scene.date
    : id === 'c04.paris'
      ? 'Париж · Януари 2023'
      : undefined;
  const pair = id === 'c04.zadar-together';
  const layers = inspecting
    ? [primary]
    : [
        ...(!still && id === 'c04.plitvice' ? ['a04-zadar-sunset'] : []),
        ...((!still && shot.overlap) || pair ? [previous.assetId] : []),
        ...(flight ? ['a04-clouds'] : []),
        primary,
      ];
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const apply = () => {
      const local = (playback.getFrame()?.positionMs ?? startMs) - startMs;
      const at = local + shot.startMs;
      const move = (a: number, b: number) => progress(at, a, b);
      const enter =
        still || !shot.overlap ? 1 : progress(local, 0, shot.overlap);
      const drift = still ? 0 : progress(local, 0, shot.endMs - shot.startMs);
      const push = move(1280, 3400);
      const values = {
        '--enter': enter,
        '--drift': drift,
        '--line': inspecting
          ? 1
          : cue
            ? readable(at, cue[0], cue[1], still)
            : 0,
        '--title': inspecting ? 1 : 1 - move(1850, 2510),
        '--approach': flight ? push : 0,
        '--zoom': flight ? 1 + 0.65 * push + 2.25 * push ** 3 : 1,
        '--glass': flight ? move(1630, 2380) : 0,
        '--sky': flight ? move(2380, 2970) : 1,
        '--frame': flight ? 1 - move(2770, 3360) : 1,
        '--light': !still && index === 2 ? Math.sin(enter * Math.PI) * 0.46 : 0,
      };
      for (const [key, value] of Object.entries(values))
        if (node.style.getPropertyValue(key) !== String(value))
          node.style.setProperty(key, String(value));
    };
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
    };
  }, [cue, flight, index, inspecting, playback, shot, startMs, still]);
  function print(assetId: string) {
    const role = assetId === primary ? 'primary' : 'edge';
    const asset = assets.find((asset) => asset.id === assetId);
    if (!asset || asset.kind === 'audio')
      throw new Error('Missing film print ' + assetId);
    const image = resolveLocalImage?.(assetId);
    return (
      <figure
        key={assetId}
        data-asset={assetId}
        data-inspected={inspecting || undefined}
        data-paper-target={index === 0 && role === 'primary' ? '' : undefined}
        data-forward={
          [
            'a04-pompeii',
            'a04-rome',
            'a04-milan',
            'a04-zagreb',
            'a04-venice',
          ].includes(assetId) || undefined
        }
        data-role={role}
        aria-hidden={role === 'edge' || undefined}
        data-outgoing={role === 'edge' || undefined}
        style={
          {
            '--ratio': image ? image.width / image.height : 0.75,
          } as CSSProperties
        }
      >
        {image && assetId === 'a04-clouds' && !inspecting && (
          <div
            className={styles.haze}
            style={{ backgroundImage: 'url("' + image.src + '")' }}
          />
        )}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt={asset.description}
            width={image.width}
            height={image.height}
            decoding="async"
            onLoad={({ currentTarget: img }) => {
              const ready = () => {
                img.dataset.ready = '';
              };
              if (img.decode)
                void img.decode().then(ready, () => {
                  img.hidden = true;
                });
              else ready();
            }}
            onError={({ currentTarget }) => {
              currentTarget.hidden = true;
            }}
          />
        )}
        {flight && role === 'primary' && image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            src={image.src}
            className={styles.glass}
            style={{ clipPath: 'url(#' + aperture + ')' }}
          />
        )}
        <span>Архивната снимка не е налична</span>
      </figure>
    );
  }
  return (
    <article
      ref={root}
      lang="bg"
      className={styles.stage}
      data-story-travel-stage=""
      data-story-optical-stage=""
      data-story-page={scene.interval.pageId}
      data-beat={id}
      data-shot={id}
      data-still={still || undefined}
      data-inspecting={inspecting || undefined}
      data-turn={turn}
    >
      <h2>{scene.chapterTitle}</h2>
      {date && <time dateTime={scene.dateTime}>{date}</time>}
      <div className={styles.field}>
        {flight && (
          <svg width="0" height="0" aria-hidden="true">
            <defs>
              <clipPath id={aperture} clipPathUnits="objectBoundingBox">
                {/* Cabin outside the inner seal, traced in a 360 × 800 reference frame. */}
                <path
                  clipRule="evenodd"
                  transform="scale(0.00277777778 0.00125)"
                  d="M0 0H360V800H0Z M156 212 Q216 230 274 202 C317 220 341 263 339 315 L335 407 C333 482 312 504 248 503 L191 503 C133 502 117 471 111 409 L100 321 C96 272 117 232 156 212Z"
                />
              </clipPath>
            </defs>
          </svg>
        )}
        {layers.map(print)}
      </div>
      {caption && <p>{caption}</p>}
    </article>
  );
}
