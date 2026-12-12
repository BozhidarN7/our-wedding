'use client';

import { isComposing } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import {
  type KeyboardEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { StoryAlbum } from '../content';
import { StoryPageTurn } from '../StoryPageTurn';
import { renderAlbumPage } from './renderAlbumPage';
import styles from './StoryAlbumReader.module.css';

const chapterNumbers = [1, 2, 3, 4, 5, 6];

type StoryAlbumReaderProps = {
  album: StoryAlbum;
  previewLabel?: string;
};

type Reading = { index: number; step: -1 | 1 | null };

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 12"
      fill="none"
      width="20"
      height="12"
    >
      <path
        d={back ? 'M19 6H2m0 0 4-4M2 6l4 4' : 'M1 6h17m0 0-4-4m4 4-4 4'}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StoryAlbumReader({
  album,
  previewLabel,
}: StoryAlbumReaderProps) {
  const [reading, setReading] = useState<Reading | null>(null);
  const index = reading?.index ?? null;
  const step = reading?.step ?? null;
  const openButton = useRef<HTMLButtonElement>(null);
  const lastIndex = useRef(index);
  const id = useId();
  const titleId = `${id}-title`;
  const firstPageTitleId = `${titleId}-left`;
  const positionId = `${id}-position`;

  const pages = album.chapters.flatMap((chapter, chapterIndex) =>
    chapter.pages.map((page) => ({
      page,
      chapterTitle: chapter.title,
      chapterNumber: chapterIndex + 1,
    })),
  );
  const current = index === null ? null : pages[index];
  const pageNumber = (index ?? 0) + 1;
  const facing = pages[pageNumber];
  const lastPageNumber = facing ? pageNumber + 1 : pageNumber;
  const turned = (pageNumber - 1) / 2;
  const { cover } = album;
  const titleAccent = cover?.titleAccent;
  const titlePrefix =
    titleAccent && album.title.endsWith(` ${titleAccent}`)
      ? album.title.slice(0, -titleAccent.length)
      : null;

  useLayoutEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    if (index === null) openButton.current?.focus();
    else document.getElementById(firstPageTitleId)?.focus();
  }, [index, firstPageTitleId]);

  function turn(direction: -1 | 1) {
    setReading((currentReading) => {
      if (!currentReading || currentReading.step !== null)
        return currentReading;
      const destination = currentReading.index + 2 * direction;
      return destination >= 0 && destination < pages.length
        ? { ...currentReading, step: direction }
        : currentReading;
    });
  }

  function finishTurn() {
    setReading((currentReading) =>
      currentReading && currentReading === reading && step !== null
        ? { index: currentReading.index + 2 * step, step: null }
        : currentReading,
    );
  }

  function renderPage(pageIndex: number, side?: 'left' | 'right') {
    const entry = pages[pageIndex];
    if (!entry) {
      return (
        <div className={styles.endpaper} aria-hidden="true">
          {cover?.monogram && (
            <span className={styles.monogram}>{cover.monogram}</span>
          )}
          <p>{cover?.names ?? album.title}</p>
        </div>
      );
    }

    return renderAlbumPage({
      ...entry,
      assets: album.assets,
      titleId: side === 'left' ? firstPageTitleId : side && `${titleId}-right`,
      positionId: side === 'left' ? positionId : undefined,
    });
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
      setReading(null);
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
        {current ? (
          <>
            <h1 className={styles.srOnly}>{album.title}</h1>
            <div className={styles.book}>
              <StoryPageTurn
                left={renderPage(pageNumber - 1, 'left')}
                right={renderPage(pageNumber, 'right')}
                destination={
                  step === null
                    ? null
                    : {
                        direction: step === 1 ? 'forward' : 'backward',
                        left: renderPage(pageNumber - 1 + 2 * step),
                        right: renderPage(pageNumber + 2 * step),
                        lifting: renderPage(
                          step === 1 ? pageNumber : pageNumber - 1,
                        ),
                      }
                }
                turned={turned}
                remaining={Math.floor(pages.length / 2) - turned}
                onFinish={finishTurn}
              />
            </div>
            <div className={styles.readingControls}>
              <ol
                className={styles.progress}
                role="list"
                aria-label="Глави на албума"
              >
                {chapterNumbers.map((number) => (
                  <li
                    key={number}
                    aria-current={
                      number === current.chapterNumber ? 'step' : undefined
                    }
                    data-past={number < current.chapterNumber || undefined}
                    data-facing={number === facing?.chapterNumber || undefined}
                  >
                    <span className={styles.srOnly}>Глава {number}</span>
                  </li>
                ))}
              </ol>
              <nav className={styles.rail} aria-label="Разлистване на албума">
                <Button
                  className={styles.control}
                  disabled={step !== null || pageNumber === 1}
                  focusableWhenDisabled={step !== null && pageNumber !== 1}
                  aria-keyshortcuts="ArrowLeft"
                  onClick={() => turn(-1)}
                >
                  <Arrow back /> Назад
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
                    от {chapterNumbers.length}.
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
                  Напред <Arrow />
                </Button>
              </nav>
              <Button
                className={`${styles.control} ${styles.exit}`}
                aria-keyshortcuts="Escape"
                onClick={() => setReading(null)}
              >
                Затвори албума
              </Button>
            </div>
          </>
        ) : (
          <>
            <article className={styles.cover} aria-labelledby={titleId}>
              <div className={styles.coverImprint}>
                {cover && (
                  <span className={styles.monogram} aria-hidden="true">
                    {cover.monogram}
                  </span>
                )}
                <h1 className={styles.coverTitle} id={titleId}>
                  {titlePrefix ? (
                    <>
                      {titlePrefix}
                      <em>{titleAccent}</em>
                    </>
                  ) : (
                    album.title
                  )}
                </h1>
                <span className={styles.coverRule} aria-hidden="true" />
                {cover && <p className={styles.coverNames}>{cover.names}</p>}
              </div>
            </article>
            <div className={styles.entry}>
              {cover && <p>{cover.introduction}</p>}
              <Button
                className={`button-primary ${styles.control}`}
                ref={openButton}
                disabled={!pages.length}
                onClick={() => setReading({ index: 0, step: null })}
              >
                Отвори албума <Arrow />
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
