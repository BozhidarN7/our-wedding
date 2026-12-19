import { Button } from '@ui-sdk/react/button';
import type { StoryAlbum } from '../content';
import styles from './StoryAlbumReader.module.css';

export function AlbumArrow({ back = false }: { back?: boolean }) {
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

export function AlbumChapterProgress({
  current,
  facing,
  chapters,
  firstChapterNumber = 1,
  onSelect,
}: {
  current: number;
  facing?: number;
  chapters?: StoryAlbum['chapters'];
  firstChapterNumber?: number;
  onSelect?: (chapterId: string) => void;
}) {
  return (
    <ol className={styles.progress} role="list" aria-label="Глави на албума">
      {chapters && onSelect
        ? chapters.map(({ id, title }, index) => (
            <li key={id} data-jump="">
              <Button
                aria-current={
                  firstChapterNumber + index === current ? 'step' : undefined
                }
                aria-label={`Отначало: ${title}`}
                onClick={() => onSelect(id)}
              />
            </li>
          ))
        : [1, 2, 3, 4, 5, 6].map((number) => (
            <li
              key={number}
              aria-current={number === current ? 'step' : undefined}
              data-past={number < current || undefined}
              data-facing={number === facing || undefined}
            >
              <span className={styles.srOnly}>Глава {number}</span>
            </li>
          ))}
    </ol>
  );
}

export function AlbumPhotoGroups({
  title,
  index,
  count,
  turning,
  select,
}: {
  title: string;
  index: number;
  count: number;
  turning: boolean;
  select: (index: number) => void;
}) {
  return (
    <nav className={styles.photoGroups} aria-label={`${title}: снимки`}>
      <Button
        aria-label="Предишна снимка или група"
        disabled={turning || index === 0}
        focusableWhenDisabled
        onClick={() => select(index - 1)}
      >
        <AlbumArrow back />
      </Button>
      <span role="status">
        {index + 1} / {count}
      </span>
      <Button
        aria-label="Следваща снимка или група"
        disabled={turning || index === count - 1}
        focusableWhenDisabled
        onClick={() => select(index + 1)}
      >
        <AlbumArrow />
      </Button>
    </nav>
  );
}

export function AlbumReadingRail({
  endpaper,
  toEndpaper,
  spreadPosition,
  pageNumber,
  lastPageNumber,
  totalPages,
  chapterNumber,
  facingChapter,
  positionId,
  turning,
  turn,
}: {
  endpaper?: boolean;
  toEndpaper?: boolean;
  spreadPosition?: { number: number; total: number };
  pageNumber: number;
  lastPageNumber: number;
  totalPages: number;
  chapterNumber: number;
  facingChapter?: number;
  positionId: string;
  turning: boolean;
  turn: (direction: -1 | 1) => void;
}) {
  return (
    <nav className={styles.rail} aria-label="Разлистване на албума">
      <Button
        className={styles.control}
        disabled={turning || pageNumber === 1}
        focusableWhenDisabled={turning && pageNumber !== 1}
        aria-keyshortcuts="ArrowLeft"
        onClick={() => turn(-1)}
      >
        <AlbumArrow back /> {endpaper ? 'Обратно към предложението' : 'Назад'}
      </Button>
      <p className={styles.count}>
        <span aria-hidden="true">
          {String(pageNumber).padStart(2, '0')}
          {facingChapter && `–${String(lastPageNumber).padStart(2, '0')}`}
          <span className={styles.slash}>/</span>
          {String(totalPages).padStart(2, '0')}
        </span>
        <span className={styles.srOnly} id={positionId}>
          {spreadPosition
            ? `Разтвор ${spreadPosition.number}`
            : facingChapter !== undefined
              ? `Страници ${pageNumber}–${lastPageNumber}`
              : `Страница ${pageNumber}`}{' '}
          от {spreadPosition?.total ?? totalPages}.{' '}
          {facingChapter && facingChapter !== chapterNumber
            ? `Глави ${chapterNumber} и ${facingChapter}`
            : `Глава ${chapterNumber}`}{' '}
          от 6.
        </span>
      </p>
      {!endpaper && (
        <Button
          className={styles.control}
          disabled={turning || lastPageNumber === totalPages}
          focusableWhenDisabled={turning && lastPageNumber !== totalPages}
          aria-keyshortcuts="ArrowRight"
          onClick={() => turn(1)}
        >
          {toEndpaper ? 'Последна страница' : 'Напред'} <AlbumArrow />
        </Button>
      )}
    </nav>
  );
}

export function AlbumCorners({
  spread,
  total,
  turn,
}: {
  spread: number;
  total: number;
  turn: (dir: 1 | -1) => void;
}) {
  return (
    <>
      {([-1, 1] as const).map(
        (dir) =>
          spread + dir >= 0 &&
          spread + dir < total && (
            <button
              type="button"
              className={styles.corner}
              key={dir}
              data-back={dir === -1 || undefined}
              aria-label={dir === 1 ? 'Разлисти напред' : 'Разлисти назад'}
              onClick={() => turn(dir)}
            />
          ),
      )}
    </>
  );
}
