'use client';

import { gsap } from 'gsap';
import { useId, useLayoutEffect, useRef } from 'react';
import styles from './StoryCinematicBook.module.css';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import { followStoryAnimation } from '@/components/our-story/followStoryAnimation';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import { StoryPageComposition } from '@/components/our-story/StoryPageComposition';

type StoryCinematicBookProps = {
  album: Pick<StoryAlbum, 'title' | 'cover'>;
  playback: StoryPlayback;
  snapshot: ReturnType<StoryPlayback['getSnapshot']>;
  scene?: StoryCompositionScene;
  facingScene?: StoryCompositionScene;
  resolveLocalImage?: StoryImageResolver;
};

export function StoryCinematicBook({
  album,
  playback,
  snapshot: { interval, status, inspection, showSettledBeat },
  scene,
  facingScene,
  resolveLocalImage,
}: StoryCinematicBookProps) {
  const turning =
    interval?.kind === 'opening' || interval?.kind === 'page-turn';
  const turnId = turning && status !== 'completed' ? interval.id : undefined;
  const front = !interval || interval.kind === 'opening';
  const chapterPage = scene?.desktopSpread === 'chapter';
  const split = chapterPage && scene.leftPrints !== undefined;
  const scenePosition =
    scene && (turnId ? scene.interval.endMs : scene.interval.startMs);
  const sheet = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    if (!turnId || !sheet.current || !shade.current) return;
    const roll = gsap.timeline({ paused: true });
    roll
      .fromTo(
        sheet.current,
        { rotationY: 0 },
        {
          rotationY: -180,
          duration: 1,
          ease: 'power1.inOut',
          force3D: false,
        },
        0,
      )
      .fromTo(
        shade.current,
        { opacity: 0 },
        { opacity: 0.52, duration: 0.45 },
        0,
      )
      .to(
        shade.current,
        { opacity: 0, duration: 0.52, ease: 'power1.in' },
        0.48,
      );
    return followStoryAnimation(playback, turnId, roll);
  }, [playback, turnId]);

  return (
    <div
      className={front ? styles.book : `${readerStyles.book} ${styles.book}`}
      data-book={front ? (turnId ? 'opening' : 'closed') : 'open'}
      data-story-turn={turnId}
      data-chapter-page={chapterPage || undefined}
    >
      {chapterPage && (
        <h2 className={styles.chapterTitle}>{scene.chapterTitle}</h2>
      )}
      {!front && (split || facingScene) && (
        <div
          className={styles.facing}
          data-story-side="left"
          aria-hidden={split ? undefined : true}
        >
          {split ? (
            <StoryPageComposition
              scene={scene}
              positionMs={scenePosition ?? 0}
              playback={playback}
              showSettledBeat={showSettledBeat}
              selectedPhotoId={inspection?.assetId}
              inspecting={status === 'inspecting'}
              spreadSide="left"
              resolveLocalImage={resolveLocalImage}
            />
          ) : (
            facingScene && (
              <StoryPageComposition
                scene={facingScene}
                positionMs={facingScene.interval.endMs}
                supporting
                resolveLocalImage={resolveLocalImage}
              />
            )
          )}
        </div>
      )}
      <div
        className={styles.leaf}
        data-story-side={front ? undefined : 'right'}
      >
        <div className={styles.underleaf} aria-hidden="true">
          <div ref={shade} className={styles.shade} />
        </div>
        <div className={styles.sheet} ref={sheet}>
          <div className={styles.front}>
            {front ? (
              <StoryAlbumCover
                {...album}
                className={styles.cover}
                titleId={titleId}
              />
            ) : scene ? (
              <StoryPageComposition
                scene={scene}
                positionMs={scenePosition ?? 0}
                spreadSide={chapterPage ? 'right' : undefined}
                playback={playback}
                showSettledBeat={showSettledBeat}
                selectedPhotoId={inspection?.assetId}
                inspecting={status === 'inspecting'}
                resolveLocalImage={resolveLocalImage}
              />
            ) : null}
          </div>
          {turnId && <div className={styles.back} aria-hidden="true" />}
        </div>
      </div>
    </div>
  );
}
