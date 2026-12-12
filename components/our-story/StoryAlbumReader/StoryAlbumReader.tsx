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
} from './albumControls';
import { getReadingSpreads, renderAlbumPage } from './renderAlbumPage';
import styles from './StoryAlbumReader.module.css';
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
      page,
      chapterTitle: chapter.title,
      chapterNumber: firstChapterNumber + chapterIndex,
    })),
  );
  const spreads = getReadingSpreads(
    pages.map(({ page }) => page),
    wide,
  );
  const spread = reading
    ? spreads.findLastIndex(({ start }) => start <= reading.index)
    : -1;
  const index = spreads[spread]?.start ?? null;
  const nextSpread = reading?.step ? spreads[spread + reading.step] : undefined;
  const step = nextSpread && reading ? reading.step : null;
  const current = index === null ? null : pages[index];
  const pageNumber = (index ?? 0) + 1;
  const facingIndex = spreads[spread]?.facing;
  const facing = facingIndex === undefined ? null : pages[facingIndex];
  const lastPageNumber = facing ? pageNumber + 1 : pageNumber;
  const { cover } = album;

  useLayoutEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    if (index === null) openButton.current?.focus();
    else document.getElementById(firstPageTitleId)?.focus();
  }, [index, firstPageTitleId]);

  function turn(direction: -1 | 1) {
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

  function close() {
    if (onExit) onExit();
    else {
      setReading(null);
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
    const group = photoGroups[page.id] ?? page.beats.length - 1;
    return renderAlbumPage({
      ...entry,
      assets: album.assets,
      titleId: focus ? firstPageTitleId : undefined,
      positionId: focus ? positionId : undefined,
      resolveLocalImage,
      view,
      beatIndex: !view && !page.desktopSpread ? group : undefined,
      groupControls: interactive &&
        !view &&
        !page.desktopSpread &&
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

  function renderSpread(
    { start: pageIndex, facing }: (typeof spreads)[number],
    focus = false,
  ) {
    if (!wide) return { left: null, right: renderPage(pageIndex, focus) };
    const { desktopSpread } = pages[pageIndex].page;
    if (desktopSpread === 'note-detail') {
      return {
        left: renderPage(pageIndex, focus, 'whole-note'),
        right: renderPage(pageIndex, false, 'note-detail'),
      };
    }
    if (desktopSpread === 'photo-pair') {
      return {
        left: renderPage(pageIndex, focus, 'first-photo'),
        right: renderPage(pageIndex, false, 'last-photo'),
      };
    }
    if (facing !== undefined) {
      return {
        left: renderPage(pageIndex, focus),
        right: renderPage(facing, false, undefined, focus),
      };
    }
    return {
      left: renderPage(Math.max(0, pageIndex - 1), false, 'supporting'),
      right: renderPage(pageIndex, focus),
    };
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      !current ||
      event.defaultPrevented ||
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
        <p>{cover?.names ?? album.title}</p>
        {previewLabel && <p>{previewLabel}</p>}
      </header>

      <div className={styles.desk}>
        {current && index !== null ? (
          <>
            <h1 className={styles.srOnly}>{album.title}</h1>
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
            <div className={styles.readingControls}>
              <AlbumChapterProgress
                current={current.chapterNumber}
                facing={facing?.chapterNumber}
              />
              <nav className={styles.rail} aria-label="Разлистване на албума">
                <Button
                  className={styles.control}
                  disabled={step !== null || pageNumber === 1}
                  focusableWhenDisabled={step !== null && pageNumber !== 1}
                  aria-keyshortcuts="ArrowLeft"
                  onClick={() => turn(-1)}
                >
                  <AlbumArrow back /> Назад
                </Button>
                <p className={styles.count}>
                  <span aria-hidden="true">
                    {String(pageNumber).padStart(2, '0')}
                    {facing && `–${String(lastPageNumber).padStart(2, '0')}`}
                    <span className={styles.slash}>/</span>
                    {String(pages.length).padStart(2, '0')}
                  </span>
                  <span className={styles.srOnly} id={positionId}>
                    {facing
                      ? `Страници ${pageNumber}–${lastPageNumber}`
                      : `Страница ${pageNumber}`}{' '}
                    от {pages.length}.{' '}
                    {facing && facing.chapterNumber !== current.chapterNumber
                      ? `Глави ${current.chapterNumber} и ${facing.chapterNumber}`
                      : `Глава ${current.chapterNumber}`}{' '}
                    от 6.
                  </span>
                </p>
                <Button
                  className={styles.control}
                  disabled={step !== null || lastPageNumber === pages.length}
                  focusableWhenDisabled={
                    step !== null && lastPageNumber !== pages.length
                  }
                  aria-keyshortcuts="ArrowRight"
                  onClick={() => turn(1)}
                >
                  Напред <AlbumArrow />
                </Button>
              </nav>
              <Button
                className={`${styles.control} ${styles.exit}`}
                aria-keyshortcuts="Escape"
                onClick={close}
              >
                Затвори албума
              </Button>
            </div>
          </>
        ) : (
          <>
            <StoryAlbumCover
              title={album.title}
              cover={cover}
              titleId={titleId}
            />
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
