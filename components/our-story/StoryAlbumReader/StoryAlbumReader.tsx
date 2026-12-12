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
import { renderAlbumPage } from './renderAlbumPage';
import styles from './StoryAlbumReader.module.css';

const chapterNumbers = [1, 2, 3, 4, 5, 6];

type StoryAlbumReaderProps = {
  album: StoryAlbum;
  previewLabel?: string;
};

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
  const [index, setIndex] = useState<number | null>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastIndex = useRef(index);
  const id = useId();
  const titleId = `${id}-title`;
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
  const { cover } = album;
  const titleAccent = cover?.titleAccent;
  const titlePrefix =
    titleAccent && album.title.endsWith(` ${titleAccent}`)
      ? album.title.slice(0, -titleAccent.length)
      : null;

  useLayoutEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    (index === null ? openButton : heading).current?.focus();
  }, [index]);

  function turn(step: -1 | 1) {
    setIndex((currentIndex) =>
      currentIndex === null
        ? null
        : Math.min(pages.length - 1, Math.max(0, currentIndex + step)),
    );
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
      setIndex(null);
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
            {renderAlbumPage({
              page: current.page,
              chapterTitle: current.chapterTitle,
              assets: album.assets,
              titleId,
              positionId,
              headingRef: heading,
            })}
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
                  >
                    <span className={styles.srOnly}>Глава {number}</span>
                  </li>
                ))}
              </ol>
              <nav className={styles.rail} aria-label="Разлистване на албума">
                <Button
                  className={styles.control}
                  disabled={pageNumber === 1}
                  aria-keyshortcuts="ArrowLeft"
                  onClick={() => turn(-1)}
                >
                  <Arrow back /> Назад
                </Button>
                <p className={styles.count}>
                  <span aria-hidden="true">
                    {String(pageNumber).padStart(2, '0')}
                    <span className={styles.slash}>/</span>
                    {String(pages.length).padStart(2, '0')}
                  </span>
                  <span className={styles.srOnly} id={positionId}>
                    Страница {pageNumber} от {pages.length}. Глава{' '}
                    {current.chapterNumber} от {chapterNumbers.length}.
                  </span>
                </p>
                <Button
                  className={styles.control}
                  disabled={pageNumber === pages.length}
                  aria-keyshortcuts="ArrowRight"
                  onClick={() => turn(1)}
                >
                  Напред <Arrow />
                </Button>
              </nav>
              <Button
                className={`${styles.control} ${styles.exit}`}
                aria-keyshortcuts="Escape"
                onClick={() => setIndex(null)}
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
                onClick={() => setIndex(0)}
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
