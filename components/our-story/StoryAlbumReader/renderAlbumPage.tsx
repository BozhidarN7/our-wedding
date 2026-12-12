import type { StoryAlbum, StoryImageResolver, StoryPage } from '../content';
import styles from './StoryAlbumReader.module.css';

type AlbumPageProps = {
  page: StoryPage;
  chapterTitle: string;
  assets: StoryAlbum['assets'];
  titleId?: string;
  positionId?: string;
  resolveLocalImage?: StoryImageResolver;
};

export function renderAlbumPage({
  page,
  chapterTitle,
  assets,
  titleId,
  positionId,
  resolveLocalImage,
}: AlbumPageProps) {
  // Manual reading opens on the page's settled composition, not its timed reveal.
  const beat = page.beats.at(-1);
  const date = beat?.date === undefined ? page.date : beat.date;
  const dateTime = beat?.date === undefined ? page.dateTime : undefined;
  const caption = beat?.caption === undefined ? page.caption : beat.caption;
  const layout = beat?.composition.layout ?? 'text';
  const dateLabel =
    date &&
    (dateTime ? (
      <time className={styles.date} dateTime={dateTime}>
        {date}
      </time>
    ) : (
      <span className={styles.date}>{date}</span>
    ));
  const dateIsTitle = !page.title && Boolean(date);

  return (
    <article
      className={styles.leaf}
      data-layout={layout}
      data-emphasize-date={page.emphasizeDate}
      aria-labelledby={titleId}
      key={page.id}
    >
      <header className={styles.leafHeading} data-date-title={dateIsTitle}>
        <h2
          id={titleId}
          aria-describedby={positionId}
          tabIndex={positionId ? -1 : undefined}
        >
          {dateIsTitle ? dateLabel : (page.title ?? chapterTitle)}
        </h2>
        {!dateIsTitle && dateLabel}
      </header>
      {beat?.composition.prints && (
        <div className={styles.prints}>
          {beat.composition.prints.map((print) => {
            const asset = assets.find(({ id }) => id === print.assetId);
            if (
              !asset ||
              asset.kind === 'audio' ||
              asset.approval === 'rejected'
            )
              return null;

            const source = resolveLocalImage?.(asset.id);
            const image = source && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={source.src}
                {...source}
                alt={asset.description}
                decoding="async"
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            );

            if (print.role === 'artifact' && asset.transcript) {
              const lineBreak = asset.transcript.lastIndexOf('\n');
              return (
                <figure className={styles.noteMount} key={asset.id}>
                  {image}
                  <blockquote className={styles.note}>
                    {lineBreak === -1 ? (
                      asset.transcript
                    ) : (
                      <>
                        <p>{asset.transcript.slice(0, lineBreak)}</p>
                        <p>{asset.transcript.slice(lineBreak + 1)}</p>
                      </>
                    )}
                  </blockquote>
                  <figcaption className={styles.noteLabel}>
                    Набран препис
                    <span className={styles.noteMissing}>
                      {' '}
                      · оригиналът не е показан
                    </span>
                  </figcaption>
                </figure>
              );
            }

            return (
              <figure
                className={styles.print}
                data-role={print.role}
                data-wide-only={print.wideOnly}
                key={asset.id}
              >
                <div className={styles.exposure}>
                  {image}
                  <span>
                    {'placeholderLabel' in asset
                      ? asset.placeholderLabel
                      : 'Архивният материал не е показан'}
                  </span>
                </div>
                {(asset.printLabel || !source) && (
                  <figcaption>
                    {asset.printLabel ?? asset.description}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      )}
      {caption && <p className={styles.caption}>{caption}</p>}
    </article>
  );
}
