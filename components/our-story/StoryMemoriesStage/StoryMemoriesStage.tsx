'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { ease, memoryPose } from './memoriesPose';
import styles from './StoryMemoriesStage.module.css';
import {
  type StoryCompositionScene,
  getCompositionPose,
} from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type Props = {
  scene: StoryCompositionScene;
  previous?: StoryCompositionScene;
  playback: StoryPlayback;
  opening: boolean;
  still: boolean;
  selected?: string;
  resolveLocalImage?: StoryImageResolver;
};

type Print = StoryCompositionScene['prints'][number];
const primary = (scene?: StoryCompositionScene) =>
  scene?.prints.find((p) => !p.wideOnly);
const noteId = 'a01-note';

function paper(src: string) {
  return (
    <div
      className={styles.paper}
      aria-hidden="true"
      style={{ '--archive': `url("${src}")` } as CSSProperties}
    >
      <div className={styles.sheet}>
        <div className={styles.top} />
        <div className={styles.bottom}>
          <div className={styles.writing} />
          <div className={styles.reverse} />
        </div>
        <div className={styles.flap}>
          <div className={styles.reverse} />
          <div className={styles.inside} />
        </div>
      </div>
    </div>
  );
}

export function mountedNote(src: string) {
  return (
    <figure className={styles.mounted} data-asset={noteId}>
      {paper(src)}
    </figure>
  );
}

function set(node: HTMLElement, name: string, value: string | number) {
  const text = String(value);
  if (node.style.getPropertyValue(name) !== text)
    node.style.setProperty(name, text);
}

function unfold(
  node: HTMLElement,
  ms: number,
  still: boolean,
  leaving: boolean,
) {
  const across = still || leaving ? 1 : ease(ms, 500, 2190);
  const down = still || leaving ? 1 : ease(ms, 2310, 4210);
  const push = still || leaving ? 1 : ease(ms, 0, 4690);
  const exit = leaving ? ease(ms, 0, 750) : 0;
  set(node, '--across', across);
  set(node, '--flap', across === 1 ? 'hidden' : 'visible');
  set(node, '--cut', across === 1 ? '0%' : '50%');
  set(node, '--lower', across === 1 ? 'visible' : 'hidden');
  set(node, '--down', down);
  set(node, '--push', push);
  set(node, '--light', still || leaving ? 1 : ease(ms, 3050, 4810));
  set(node, '--exit', exit);
  set(node, 'opacity', 1 - ease(exit, 0.45, 1));
}

export function StoryMemoriesStage({
  scene,
  previous,
  playback,
  opening,
  still,
  selected,
  resolveLocalImage,
}: Props) {
  const root = useRef<HTMLElement>(null);
  const hero =
    scene.prints.find((p) => p.assetId === selected) ?? primary(scene)!;
  const prior = primary(previous);
  const id = hero.assetId;
  const prints: Print[] = [];
  // Keep Christmas in the distance until the two mirrors take over.
  if (!still && id === 'a03-new-year') {
    const gifts = scene.prints.find((p) => p.assetId === 'a01-christmas-gifts');
    if (gifts) prints.push(gifts);
  }
  if (
    !still &&
    prior &&
    prior.assetId !== id &&
    id !== 'a03-fruit-plate' &&
    id !== 'a01-christmas-gifts' &&
    id !== noteId
  )
    prints.push(prior);
  prints.push(hero);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const figures = Array.from(node.querySelectorAll('figure'));
    let compact = false;
    function paint() {
      if (!node) return;
      const position =
        playback.getFrame()?.positionMs ?? scene.interval.startMs;
      const ms = Math.max(0, position - scene.interval.startMs);
      const composition = getCompositionPose(scene, position, still);
      const note = id === noteId;
      const title =
        note && !opening
          ? still
            ? 1
            : ease(ms, 0, 660) * (1 - ease(ms, 2180, 3280))
          : 0;
      set(node, '--title', title);
      set(node, '--frame-caption', composition.caption);
      set(node, '--frame-reframe', composition.reframe);
      const tail = scene.interval.endMs - position;
      const line = still
        ? 1
        : note
          ? ease(ms, 2320, 3290) * ease(tail, 0, 550)
          : id === 'a01-first-new-year'
            ? ease(tail, 0, 420)
            : 1;
      set(node, '--line', line);
      const warm = still
        ? 0
        : ease(position, 16700, 20300) * (1 - ease(position, 29100, 30800));
      set(node, '--warm', warm);
      for (const figure of figures) {
        const asset = figure.dataset.asset!;
        if (asset === noteId) {
          unfold(figure, ms, still, !note);
          continue;
        }
        const pose = memoryPose(asset, id, ms, compact, still);
        set(figure, '--x', pose.x);
        set(figure, '--y', pose.y);
        set(figure, '--scale', pose.scale);
        set(figure, '--angle', pose.angle + 'deg');
        set(figure, '--depth', pose.depth);
        const release =
          asset !== id && (id === 'a01-cake' || id === 'a01-christmas-gifts')
            ? ease(tail, 0, 490)
            : 1;
        set(figure, 'opacity', pose.opacity * release);
        if (asset === 'a03-candles' || asset === 'a03-fruit-basket')
          set(figure, '--wipe', still || asset !== id ? 1 : ease(ms, 0, 760));
      }
    }
    function measure() {
      if (!node) return;
      compact = node.clientWidth < node.clientHeight * 1.12;
      paint();
    }
    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(node);
    const unsubscribe = playback.subscribeFrame(paint);
    return () => {
      unsubscribe();
      observer?.disconnect();
    };
  }, [scene, previous, playback, id, opening, still]);
  return (
    <article
      ref={root}
      className={styles.stage}
      data-first-chapter=""
      data-chapter-page=""
      data-book="open"
      data-opening-picture={opening ? '' : undefined}
      aria-hidden={opening || undefined}
      data-beat={scene.interval.id}
      data-story-page="c01"
      style={{ '--frame-reveal': 1 } as CSSProperties}
    >
      <h2>{scene.chapterTitle}</h2>
      <div className={styles.field}>
        {prints.map(({ asset, reframe }) => {
          const image = resolveLocalImage?.(asset.id);
          const note = asset.id === noteId;
          const outgoing = asset.id !== id;
          return (
            <figure
              key={asset.id}
              data-asset={asset.id}
              data-outgoing={outgoing || undefined}
              aria-hidden={outgoing || undefined}
              data-inspected={selected === asset.id || undefined}
              className={note ? styles.note : styles.print}
              style={
                {
                  '--ratio': image ? image.width / image.height : 0.75,
                } as CSSProperties
              }
            >
              {note && image && paper(image.src)}
              {image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image.src}
                  alt={note ? '' : asset.description}
                  className={note ? styles.probe : undefined}
                  width={image.width}
                  height={image.height}
                  decoding="sync"
                  data-reframe={reframe ? '' : undefined}
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
              )}
              {note ? (
                <blockquote aria-label="Набран препис">
                  {asset.transcript}
                </blockquote>
              ) : (
                <span>
                  {'placeholderLabel' in asset
                    ? asset.placeholderLabel
                    : 'Архивната снимка не е налична'}
                </span>
              )}
            </figure>
          );
        })}
      </div>
      {scene.caption && <p>{scene.caption}</p>}
    </article>
  );
}
