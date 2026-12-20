import styles from './StoryAlbumCover.module.css';
import type { StoryAlbum } from '@/components/our-story/content';

type StoryAlbumCoverProps = Pick<StoryAlbum, 'title' | 'cover'> & {
  className?: string;
  titleId?: string;
};

export function StoryAlbumCover({
  title,
  cover,
  className,
  titleId,
}: StoryAlbumCoverProps) {
  const accent = cover?.titleAccent;
  const prefix =
    accent && title.endsWith(` ${accent}`)
      ? title.slice(0, -accent.length)
      : null;

  return (
    <article
      data-story-album-cover=""
      className={`${styles.cover} ${className ?? ''}`}
      aria-labelledby={titleId}
    >
      <div className={styles.imprint}>
        {cover && (
          <span className={styles.monogram} aria-hidden="true">
            {cover.monogram}
          </span>
        )}
        <h1 className={styles.title} id={titleId}>
          {prefix ? (
            <>
              {prefix}
              <em>{accent}</em>
            </>
          ) : (
            title
          )}
        </h1>
        <span className={styles.rule} aria-hidden="true" />
        {cover && <p className={styles.names}>{cover.names}</p>}
      </div>
    </article>
  );
}
