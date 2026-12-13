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
import { StoryBackCover } from '@/components/our-story/StoryBackCover';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import {
  proposalChapterId,
  proposalMemories,
} from '@/components/our-story/proposalChapter';
import { StoryProposalStage } from '@/components/our-story/StoryProposalStage';
import { StoryPageComposition } from '@/components/our-story/StoryPageComposition';

type StoryCinematicBookProps = {
  album: Pick<StoryAlbum, 'title' | 'cover' | 'assets'>;
  playback: StoryPlayback;
  snapshot: ReturnType<StoryPlayback['getSnapshot']>;
  scene?: StoryCompositionScene;
  facingScene?: StoryCompositionScene;
  scenes?: ReadonlyMap<string, StoryCompositionScene>;
  resolveLocalImage?: StoryImageResolver;
  reducedMotion?: boolean;
};

export function StoryCinematicBook({
  album,
  playback,
  snapshot: { interval, status, inspection, showSettledBeat },
  scene,
  facingScene,
  scenes,
  resolveLocalImage,
  reducedMotion = false,
}: StoryCinematicBookProps) {
  const turning =
    interval?.kind === 'opening' || interval?.kind === 'page-turn';
  const turnId = turning && status !== 'completed' ? interval.id : undefined;
  const closing = interval?.kind === 'page-turn' && interval.toPageId === null;
  const closed = closing && status === 'completed';
  const proposal =
    scene?.interval.chapterId === proposalChapterId &&
    !closed &&
    (interval?.kind === 'beat' || closing);
  const portal =
    proposal &&
    (!reducedMotion || scene.interval.id === interval?.id) &&
    !showSettledBeat &&
    proposalMemories.get(scene.interval.id)?.phase === 'portal';
  const showBook = !proposal || portal || closing;
  const front = !interval || interval.kind === 'opening';
  const chapterPage = scene?.desktopSpread === 'chapter';
  const firstChapter = chapterPage && scene.interval.chapterId === 'c01';
  const split = chapterPage && scene.leftPrints !== undefined;
  const underleafScene =
    scenes && turnId && interval?.kind === 'page-turn' && firstChapter
      ? [...scenes.values()].find(
          ({ interval: beat, prints }) =>
            beat.startMs === interval.endMs &&
            beat.pageId === interval.toPageId &&
            beat.chapterId === 'c02' &&
            prints[0]?.assetId === 'a02-snow',
        )
      : undefined;
  const holdTurn = reducedMotion && !!underleafScene;
  const turnUnderleaf = turnId && !holdTurn ? underleafScene : undefined;
  const scenePosition =
    scene && (turnId ? scene.interval.endMs : scene.interval.startMs);
  const book = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    if (!turnId || holdTurn || !sheet.current || !shade.current) return;
    const roll = gsap.timeline({ paused: true });
    if (closing && book.current) {
      // Drive the hinge and the book's recentering from the same fold.
      roll.fromTo(
        book.current,
        { '--fold': 0 },
        { '--fold': 1, duration: proposal ? 0.8 : 1, ease: 'power2.inOut' },
        proposal ? 0.2 : 0,
      );
      return followStoryAnimation(playback, turnId, roll);
    }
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
  }, [playback, turnId, closing, proposal, holdTurn]);

  return (
    <>
      {showBook && (
        <div
          ref={book}
          className={
            front ? styles.book : `${readerStyles.book} ${styles.book}`
          }
          data-book={front ? (turnId ? 'opening' : 'closed') : 'open'}
          data-story-turn={turnId}
          data-story-closing={closing || undefined}
          data-story-finished={closed || undefined}
          data-chapter-page={chapterPage || undefined}
          data-first-chapter={firstChapter || undefined}
          aria-hidden={proposal || undefined}
          data-story-portal={portal || undefined}
        >
          {chapterPage && (
            <h2 className={styles.chapterTitle} hidden={closed}>
              {scene.chapterTitle}
            </h2>
          )}
          {!front && (split || facingScene) && (
            <div
              className={styles.facing}
              data-story-side="left"
              aria-hidden={closed || !split || undefined}
            >
              {split && !portal ? (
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
                !portal &&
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
            <div
              className={styles.underleaf}
              data-story-underleaf={turnUnderleaf ? '' : undefined}
              aria-hidden="true"
              inert={!!turnUnderleaf}
            >
              {turnUnderleaf && (
                <div className={styles.underleafContent}>
                  <StoryPageComposition
                    scene={{ ...turnUnderleaf, caption: null }}
                    positionMs={turnUnderleaf.interval.endMs}
                    spreadSide="right"
                    resolveLocalImage={resolveLocalImage}
                  />
                </div>
              )}
              <div ref={shade} className={styles.shade} />
            </div>
            <div className={styles.sheet} ref={sheet}>
              <div className={styles.front} aria-hidden={closed || undefined}>
                {closing && chapterPage && (
                  <span className={styles.foldTitle} aria-hidden="true">
                    {scene.chapterTitle}
                  </span>
                )}
                {front ? (
                  <StoryAlbumCover
                    {...album}
                    className={styles.cover}
                    titleId={titleId}
                  />
                ) : scene ? (
                  <StoryPageComposition
                    scene={portal ? { ...scene, caption: null } : scene}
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
              {closing ? (
                <div
                  className={`${styles.back} ${styles.hardcover}`}
                  inert={!closed}
                >
                  <StoryBackCover />
                </div>
              ) : (
                turnId && <div className={styles.back} aria-hidden="true" />
              )}
            </div>
          </div>
        </div>
      )}
      {proposal && (
        <StoryProposalStage
          album={album}
          book={book}
          playback={playback}
          scene={scene}
          reducedMotion={reducedMotion}
          settled={showSettledBeat}
          selectedPhotoId={inspection?.assetId}
          closing={!!closing}
          resolveLocalImage={resolveLocalImage}
        />
      )}
    </>
  );
}
