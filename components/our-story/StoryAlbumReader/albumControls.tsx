import { Button } from '@ui-sdk/react/button';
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
}: {
  current: number;
  facing?: number;
}) {
  return (
    <ol className={styles.progress} role="list" aria-label="Глави на албума">
      {[1, 2, 3, 4, 5, 6].map((number) => (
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
