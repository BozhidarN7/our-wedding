'use client';

import { Button } from '@ui-sdk/react/button';
import { useId, useState } from 'react';
import type { StoryAlbum, StoryImageResolver } from '../content';
import { StoryPageTurn } from '../StoryPageTurn';
import { useAdjacentPrints, useWideReader } from './useReaderLayout';
import { type Drag, usePageDrag } from './usePageDrag';
import {
  AlbumChapterProgress,
  AlbumCorners,
  AlbumReadingRail,
} from './albumControls';
import { renderReadingSpread } from './renderAlbumPage';
import {
  type Reading,
  createPageRenderer,
  getReaderPages,
  getReaderPosition,
} from './renderReaderPage';
import styles from './StoryAlbumReader.module.css';
import { StoryBrowseButton } from './StoryBrowseButton';
import { useReaderFocus } from './useReaderFocus';
import { handleReaderKeys } from './handleReaderKeys';
import { StoryBackCover } from '@/components/our-story/StoryBackCover';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';
import {
  type AlbumExit,
  StoryAlbumExit,
  getAlbumExit,
} from '@/components/our-story/StoryAlbumExit';
import { StoryReaderEntrance } from '@/components/our-story/StoryReaderEntrance';

type StoryAlbumReaderProps = {
  album: StoryAlbum;
  previewLabel?: string;
  firstChapterNumber?: number;
  initiallyOpen?: boolean;
  initialCoverBounds?: DOMRectReadOnly;
  onExit?: () => void;
  resolveLocalImage?: StoryImageResolver;
};

export function StoryAlbumReader({
  album,
  previewLabel,
  firstChapterNumber = 1,
  initiallyOpen = false,
  initialCoverBounds,
  onExit,
  resolveLocalImage,
}: StoryAlbumReaderProps) {
  const [reading, setReading] = useState<Reading | null>(
    initiallyOpen
      ? { index: 0, step: null, opening: initialCoverBounds }
      : null,
  );
  const [exit, setExit] = useState<AlbumExit>();
  const [backCoverOpen, setBackCoverOpen] = useState(false);
  const [photoGroups, setPhotoGroups] = useState<Record<string, number>>({});
  const wide = useWideReader();
  const id = useId();
  const titleId = `${id}-title`;
  const firstPageTitleId = `${titleId}-left`;
  const positionId = `${id}-position`;

  const pages = getReaderPages(album, firstChapterNumber);
  const { spreads, spread, index, nextSpread } = getReaderPosition(
    pages,
    wide,
    reading,
  );
  const step = nextSpread && reading ? reading.step : null;
  const current = index === null ? null : pages[index];
  const pageNumber = (index ?? 0) + 1;
  const facing = pages[spreads[spread]?.facing ?? -1];
  const lastPageNumber = facing ? pageNumber + 1 : pageNumber;
  const { cover, title } = album;
  const chapterPages = pages[0]?.page.desktopSpread === 'chapter';
  const hasBackCover = !!album.endpaperTurn && index === pages.length - 1;
  const lastBeat = (current?.page.beats.length ?? 1) - 1;
  const atLastBeat = !!current && photoGroups[current.page.id] === lastBeat;
  const opening = reading?.opening;

  const { shell, openButton, rememberIndex } = useReaderFocus(
    index,
    !!opening,
    firstPageTitleId,
  );

  const memory = current?.memory;
  const double =
    wide || !!memory || !!(nextSpread && pages[nextSpread.start].memory);
  const gestures = usePageDrag(!!memory && !opening && !step && !exit, turn);
  useAdjacentPrints(memory, resolveLocalImage);
  function turn(direction: -1 | 1, drag?: Drag) {
    if (backCoverOpen) {
      if (direction === -1) setBackCoverOpen(false);
      return;
    }
    setReading((currentReading) => {
      if (
        !currentReading ||
        (currentReading.step !== null && spreads[spread + currentReading.step])
      )
        return currentReading;
      return spreads[spread + direction]
        ? { ...currentReading, step: direction, drag }
        : currentReading;
    });
  }

  function finishTurn(cancel = false) {
    setReading((currentReading) =>
      currentReading && currentReading === reading
        ? {
            index: cancel
              ? currentReading.index
              : (nextSpread?.start ?? currentReading.index),
            step: null,
          }
        : currentReading,
    );
  }

  function restartChapter(chapterId: string) {
    const target = pages.findIndex((page) => page.chapterId === chapterId);
    if (target < 0) return;
    setBackCoverOpen(false);
    setPhotoGroups({});
    setReading({ index: target, step: null });
    rememberIndex(target);
  }

  function resetReading() {
    setReading(null);
    setBackCoverOpen(false);
    setPhotoGroups({});
  }

  function close() {
    if (onExit) onExit();
    else resetReading();
  }

  const renderPage = createPageRenderer(
    pages,
    album.assets,
    firstPageTitleId,
    positionId,
    resolveLocalImage,
    photoGroups,
    step !== null,
    (id, index) => setPhotoGroups((previous) => ({ ...previous, [id]: index })),
  );
  const renderSpread = (target: (typeof spreads)[number], focus = false) =>
    renderReadingSpread(target, double, renderPage, pages, focus);

  return (
    <main
      className={styles.shell}
      ref={shell}
      tabIndex={opening ? -1 : undefined}
      onKeyDown={(event) => {
        if (current && !exit)
          handleReaderKeys(event, close, opening ? undefined : turn);
      }}
    >
      <header className={styles.masthead}>
        <p>{cover?.names ?? title}</p>
        {previewLabel && <p>{previewLabel}</p>}
      </header>

      <div className={styles.desk} inert={!!exit && !!reading}>
        {current && index !== null ? (
          <>
            <h1 className={styles.srOnly}>{title}</h1>
            {backCoverOpen ? (
              <StoryBackCover />
            ) : (
              <div
                className={styles.book}
                inert={!!opening}
                data-story-book=""
                data-memories={memory?.id}
                {...gestures}
                data-reader-opening={opening ? '' : undefined}
              >
                <StoryPageTurn
                  drag={reading?.drag}
                  {...renderSpread(spreads[spread], true)}
                  single={!double}
                  destination={
                    !nextSpread
                      ? null
                      : {
                          direction: step === 1 ? 'forward' : 'backward',
                          ...renderSpread(nextSpread),
                          lifting: renderSpread(spreads[spread])[
                            step === 1 || !double ? 'right' : 'left'
                          ],
                        }
                  }
                  turned={spread}
                  remaining={spreads.length - 1 - spread}
                  onFinish={finishTurn}
                />
                {memory && !step && (
                  <AlbumCorners
                    spread={spread}
                    total={spreads.length}
                    turn={turn}
                  />
                )}
                {opening && (
                  <StoryReaderEntrance
                    from={opening}
                    title={title}
                    cover={cover}
                    single={!double}
                    onFinish={finishTurn}
                  />
                )}
              </div>
            )}
            <div className={styles.readingControls} inert={!!opening}>
              <AlbumChapterProgress
                current={current.chapterNumber}
                facing={facing?.chapterNumber}
                chapters={chapterPages ? album.chapters : undefined}
                firstChapterNumber={firstChapterNumber}
                onSelect={restartChapter}
              />
              <div className={styles.controlRow}>
                <AlbumReadingRail
                  spreadPosition={current.spreadPosition}
                  pageNumber={pageNumber}
                  lastPageNumber={lastPageNumber}
                  totalPages={pages.length}
                  chapterNumber={current.chapterNumber}
                  facingChapter={facing?.chapterNumber}
                  positionId={positionId}
                  turning={step !== null}
                  turn={turn}
                />
                <Button
                  className={`${styles.control} ${styles.exit}`}
                  aria-keyshortcuts="Escape"
                  onClick={(event) => {
                    const motion = getAlbumExit(
                      event.currentTarget,
                      backCoverOpen,
                    );
                    if (motion) setExit(motion);
                    else close();
                  }}
                >
                  Затвори албума
                </Button>
              </div>
              {hasBackCover && step === null && (
                <Button
                  className={styles.control}
                  onClick={() => {
                    if (atLastBeat) setBackCoverOpen(!backCoverOpen);
                    else
                      setPhotoGroups((previous) => ({
                        ...previous,
                        [current.page.id]: lastBeat,
                      }));
                  }}
                >
                  {backCoverOpen
                    ? 'Обратно към снимката'
                    : atLastBeat
                      ? 'Към задната корица'
                      : 'Към предложението'}
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <StoryAlbumCover title={title} cover={cover} titleId={titleId} />
            <div className={styles.entry}>
              {cover && <p>{cover.introduction}</p>}
              <StoryBrowseButton
                className={`button-primary ${styles.control}`}
                buttonRef={openButton}
                disabled={!pages.length}
                onOpen={(opening) =>
                  setReading({ index: 0, step: null, opening })
                }
              />
            </div>
          </>
        )}
      </div>
      {exit && (
        <StoryAlbumExit
          title={title}
          cover={cover}
          exit={exit}
          onReveal={resetReading}
          onFinish={() => {
            setExit(undefined);
            onExit?.();
          }}
        />
      )}
    </main>
  );
}
