'use client';

import { isComposing } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import {
  type KeyboardEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { StoryAlbum, StoryImageResolver } from '../content';
import { StoryPageTurn } from '../StoryPageTurn';
import {
  AlbumArrow,
  AlbumChapterProgress,
  AlbumPhotoGroups,
  AlbumReadingRail,
} from './albumControls';
import {
  getReadingSpreads,
  renderAlbumPage,
  renderReadingSpread,
} from './renderAlbumPage';
import styles from './StoryAlbumReader.module.css';
import { StoryBackCover } from '@/components/our-story/StoryBackCover';
import { StoryAlbumCover } from '@/components/our-story/StoryAlbumCover';

type StoryAlbumReaderProps = {
  album: StoryAlbum;
  previewLabel?: string;
  firstChapterNumber?: number;
  initiallyOpen?: boolean;
  onExit?: () => void;
  resolveLocalImage?: StoryImageResolver;
};

type Reading = { index: number; step: -1 | 1 | null };

const spreadQuery = '(min-width: 48rem)';
function subscribeToSpread(onChange: () => void) {
  const query = window.matchMedia?.(spreadQuery);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

export function StoryAlbumReader({
  album,
  previewLabel,
  firstChapterNumber = 1,
  initiallyOpen = false,
  onExit,
  resolveLocalImage,
}: StoryAlbumReaderProps) {
  const [reading, setReading] = useState<Reading | null>(
    initiallyOpen ? { index: 0, step: null } : null,
  );
  const [backCoverOpen, setBackCoverOpen] = useState(false);
  const [photoGroups, setPhotoGroups] = useState<Record<string, number>>({});
  const wide = useSyncExternalStore(
    subscribeToSpread,
    () => window.matchMedia?.(spreadQuery).matches ?? true,
    () => true,
  );
  const openButton = useRef<HTMLButtonElement>(null);
  const lastIndex = useRef<number | null>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const firstPageTitleId = `${titleId}-left`;
  const positionId = `${id}-position`;

  const pages = album.chapters.flatMap((chapter, chapterIndex) =>
    chapter.pages.map((page) => ({
      page: page.manualBeats ? { ...page, beats: page.manualBeats } : page,
      chapterTitle: chapter.title,
      chapterId: chapter.id,
      chapterNumber: firstChapterNumber + chapterIndex,
    })),
  );
  const spreads = getReadingSpreads(
    pages.map(({ page }) => page),
    wide,
  );
  const spread = spreads.findLastIndex(
    ({ start }) => start <= (reading?.index ?? -1),
  );
  const index = spreads[spread]?.start ?? null;
  const nextSpread = reading?.step ? spreads[spread + reading.step] : undefined;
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

  useLayoutEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    if (index === null) openButton.current?.focus();
    else document.getElementById(firstPageTitleId)?.focus();
  }, [index, firstPageTitleId]);

  function turn(direction: -1 | 1) {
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
        ? { ...currentReading, step: direction }
        : currentReading;
    });
  }

  function finishTurn() {
    setReading((currentReading) =>
      currentReading && currentReading === reading
        ? { index: nextSpread?.start ?? currentReading.index, step: null }
        : currentReading,
    );
  }

  function restartChapter(chapterId: string) {
    const target = pages.findIndex((page) => page.chapterId === chapterId);
    if (target < 0) return;
    setBackCoverOpen(false);
    setPhotoGroups({});
    setReading({ index: target, step: null });
    lastIndex.current = target;
  }

  function close() {
    if (onExit) onExit();
    else {
      setReading(null);
      setBackCoverOpen(false);
      setPhotoGroups({});
    }
  }

  function renderPage(
    pageIndex: number,
    focus = false,
    view?: Parameters<typeof renderAlbumPage>[0]['view'],
    interactive = focus,
  ) {
    const entry = pages[pageIndex];
    const { page, chapterTitle } = entry;
    const chapterPage = page.desktopSpread === 'chapter';
    const group =
      photoGroups[page.id] ?? (chapterPage ? 0 : page.beats.length - 1);
    return renderAlbumPage({
      ...entry,
      assets: album.assets,
      titleId: focus ? firstPageTitleId : undefined,
      positionId: focus ? positionId : undefined,
      resolveLocalImage,
      view,
      beatIndex:
        chapterPage || (!view && !page.desktopSpread) ? group : undefined,
      inspectPhotos: interactive && !step && !!page.manualBeats,
      groupControls: interactive &&
        view !== 'chapter-right' &&
        (chapterPage || (!view && !page.desktopSpread)) &&
        page.beats.length > 1 && (
          <AlbumPhotoGroups
            title={page.title ?? chapterTitle}
            index={group}
            count={page.beats.length}
            turning={step !== null}
            select={(index) =>
              setPhotoGroups((previous) => ({ ...previous, [page.id]: index }))
            }
          />
        ),
    });
  }

  const renderSpread = (target: (typeof spreads)[number], focus = false) =>
    renderReadingSpread(target, wide, renderPage, pages, focus);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      !current ||
      event.defaultPrevented ||
      (event.target instanceof Element &&
        event.target.closest('[data-story-photo-detail]')) ||
      isComposing(event.nativeEvent) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (!event.repeat) turn(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return (
    <main className={styles.shell} onKeyDown={handleKeyDown}>
      <header className={styles.masthead}>
        <p>{cover?.names ?? title}</p>
        {previewLabel && <p>{previewLabel}</p>}
      </header>

      <div className={styles.desk}>
        {current && index !== null ? (
          <>
            <h1 className={styles.srOnly}>{title}</h1>
            {backCoverOpen ? (
              <StoryBackCover />
            ) : (
              <div className={styles.book}>
                <StoryPageTurn
                  {...renderSpread(spreads[spread], true)}
                  single={!wide}
                  destination={
                    !nextSpread
                      ? null
                      : {
                          direction: step === 1 ? 'forward' : 'backward',
                          ...renderSpread(nextSpread),
                          lifting: renderSpread(spreads[spread])[
                            step === 1 || !wide ? 'right' : 'left'
                          ],
                        }
                  }
                  turned={spread}
                  remaining={spreads.length - 1 - spread}
                  onFinish={finishTurn}
                />
              </div>
            )}
            <div className={styles.readingControls}>
              <AlbumChapterProgress
                current={current.chapterNumber}
                facing={facing?.chapterNumber}
                chapters={chapterPages ? album.chapters : undefined}
                firstChapterNumber={firstChapterNumber}
                onSelect={restartChapter}
              />
              <div className={styles.controlRow}>
                <AlbumReadingRail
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
                  onClick={close}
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
              <Button
                className={`button-primary ${styles.control}`}
                ref={openButton}
                disabled={!pages.length}
                onClick={() => setReading({ index: 0, step: null })}
              >
                Отвори албума <AlbumArrow />
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
