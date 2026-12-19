'use client';
import { type CSSProperties, useRef, useSyncExternalStore } from 'react';
import { type PaperHandoff, useHomeProjection } from './useHomeProjection';
import styles from './StoryHomeStage.module.css';
import reader from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import leaf from '@/components/our-story/StoryPageTurn/StoryPageTurn.module.css';
import {
  after,
  before,
  door,
  homeFocus,
  homeLayers,
  homeShot,
  homeTraces,
} from '@/components/our-story/homeFilm';
import { travelCues } from '@/components/our-story/travelFilm';
import type {
  StoryAsset,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type StoryHomeStageProps = {
  scene: StoryCompositionScene;
  landing?: StoryCompositionScene;
  handoff?: PaperHandoff;
  assets: readonly StoryAsset[];
  playback: StoryPlayback;
  selected?: string;
  reducedMotion: boolean;
  turn?: string;
  resolveLocalImage?: StoryImageResolver;
};

const ratios: Record<string, number> = {
  [before.assetId]: 1202 / 1600,
  [door.assetId]: 4 / 3,
  [after.assetId]: 4 / 3,
};

export function StoryHomeStage({
  scene,
  landing,
  handoff,
  assets,
  playback,
  selected,
  reducedMotion,
  turn,
  resolveLocalImage,
}: StoryHomeStageProps) {
  const root = useRef<HTMLElement>(null);
  const { id, startMs, chapterId, pageId } = scene.interval;
  const heart = chapterId === 'c04';

  const membership = () =>
    homeShot(
      id,
      (playback.getFrame()?.positionMs ?? startMs) - startMs,
      reducedMotion,
    );
  const layer = useSyncExternalStore(
    playback.subscribeFrame,
    membership,
    membership,
  );
  const primary =
    selected ??
    (handoff
      ? handoff.arriving
        ? handoff.incomingAsset
        : handoff.outgoingAsset
      : layer
        ? homeFocus(layer)
        : scene.prints[0].assetId);
  const under =
    turn && !reducedMotion && !selected
      ? (handoff?.incomingAsset ?? (heart ? door.assetId : 'a01-portrait'))
      : undefined;
  const layers = selected ? [primary] : homeLayers(layer, primary, under);
  const caption = handoff
    ? undefined
    : heart && !selected
      ? travelCues.at(-1)![2]
      : chapterId === 'c06' && !selected
        ? undefined
        : scene.caption;
  const date =
    selected || (chapterId === 'c05' && id !== 'c05.bedroom-comparison')
      ? scene.date
      : undefined;
  useHomeProjection(
    root,
    playback,
    id,
    startMs,
    reducedMotion,
    selected,
    handoff,
  );
  function inscription(picture: StoryCompositionScene) {
    const bedroom = picture.interval.id === 'c05.bedroom-comparison';
    const prior =
      bedroom && !selected && layer === 'solo'
        ? picture.prints[0].asset
        : undefined;
    const source = prior && resolveLocalImage?.(prior.id);
    return (
      <div className={styles.inscription} data-bedroom={bedroom || undefined}>
        <div className={reader.leafHeading}>
          <strong data-title={picture.chapterTitle} />
          {picture.date && (
            <div className={reader.date} data-date={picture.date} />
          )}
        </div>
        {prior && (
          <div className={styles.before}>
            {source && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={source.src}
                width={source.width}
                height={source.height}
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            )}
            <span>Архивната снимка не е налична</span>
            <small>{prior.printLabel}</small>
          </div>
        )}
        <div
          className={styles.letter}
          data-caption={
            picture.interval.id === 'c04.alpine-heart'
              ? travelCues.at(-1)![2]
              : picture.interval.chapterId === 'c05' && !bedroom
                ? undefined
                : picture.caption
          }
        />
      </div>
    );
  }
  return (
    <article
      ref={root}
      lang="bg"
      className={styles.stage}
      data-story-home-stage={handoff ? undefined : ''}
      data-story-optical-stage={handoff ? undefined : ''}
      data-cinematic-handoff={handoff?.turnId}
      aria-hidden={handoff ? true : undefined}
      data-story-page={pageId}
      data-beat={id}
      data-shot={layer}
      data-matte="charcoal"
      data-turn={turn}
      data-inspecting={selected || undefined}
      data-home-film={layer && !selected ? '' : undefined}
    >
      <header>
        <h1>{scene.chapterTitle}</h1>
        {date && <time dateTime={scene.dateTime}>{date}</time>}
      </header>
      <div
        className={styles.field}
        data-handoff-field={handoff ? '' : undefined}
      >
        <div className={styles.book}>
          <div className={styles.binding} aria-hidden="true">
            <div className={reader.book} data-album-binding="">
              <div className={styles.stacks}>
                <div className={leaf.stack + ' ' + leaf.leftStack} />
                <div className={leaf.stack + ' ' + leaf.rightStack} />
              </div>
            </div>
            <div
              className={leaf.paper + ' ' + styles.facing}
              data-book-side="left"
            >
              {inscription(scene)}
            </div>
          </div>
          {layers.map((assetId) => {
            const asset = assets.find((item) => item.id === assetId);
            if (
              !asset ||
              asset.kind === 'audio' ||
              asset.approval === 'rejected'
            )
              return null;
            const source = resolveLocalImage?.(assetId);
            const incoming = assetId === under;
            const hero = assetId === primary;
            const sheet = hero || incoming;
            const lines =
              layer &&
              !selected &&
              (assetId === before.assetId ||
                ((layer === 'pink' || layer === 'bedroom') &&
                  assetId === door.assetId));
            return (
              <div
                key={assetId}
                className={styles.layer}
                data-print={assetId}
                data-sheet={sheet || undefined}
                data-under={incoming || undefined}
                aria-hidden={incoming || undefined}
                style={
                  {
                    '--ratio': source
                      ? source.width / source.height
                      : (ratios[assetId] ?? 0.75),
                  } as CSSProperties
                }
              >
                {sheet && (
                  <div
                    className={leaf.paper + ' ' + styles.paper}
                    data-book-side="right"
                    aria-hidden="true"
                  >
                    {inscription(incoming && landing ? landing : scene)}
                  </div>
                )}
                <figure
                  data-asset={assetId}
                  data-role={incoming ? 'under' : hero ? 'primary' : 'room'}
                  data-outgoing={incoming || undefined}
                  data-inspected={selected || undefined}
                >
                  {source && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={source.src}
                      width={source.width}
                      height={source.height}
                      alt={asset.description}
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                      decoding="sync"
                      onLoad={(e) => {
                        e.currentTarget.hidden = false;
                        e.currentTarget.dataset.ready = '';
                      }}
                    />
                  )}
                  <span
                    role="img"
                    aria-label={
                      asset.description + ' — Архивната снимка не е налична'
                    }
                  >
                    Архивната снимка не е налична
                  </span>
                  {lines && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 400 300"
                      preserveAspectRatio="none"
                    >
                      {homeTraces(assetId).map((d) => (
                        <path
                          key={d}
                          d={d}
                          pathLength="1"
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                    </svg>
                  )}
                  {hero &&
                    layer === 'solo' &&
                    !selected &&
                    'printLabel' in asset && (
                      <small className={styles.after}>{asset.printLabel}</small>
                    )}
                </figure>
                {hero && under && landing && (
                  <div
                    className={leaf.paper + ' ' + styles.back}
                    data-book-side="left"
                    aria-hidden="true"
                  >
                    {inscription(landing)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {caption && <p>{caption}</p>}
    </article>
  );
}
