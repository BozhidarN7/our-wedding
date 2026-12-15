import type { CSSProperties, ReactNode } from 'react';
import type { StoryAlbum, StoryImageResolver, StoryPage } from '../content';
import styles from './StoryAlbumReader.module.css';
import { StoryManualPhoto } from '@/components/our-story/StoryManualPhoto';

export function getReadingSpreads(pages: readonly StoryPage[], wide: boolean) {
  const spreads: { start: number; facing?: number }[] = [];
  for (let i = 0; i < pages.length; ) {
    const next = pages[i + 1];
    const pair = wide && next && !pages[i].desktopSpread && !next.desktopSpread;
    spreads.push({ start: i, facing: pair ? i + 1 : undefined });
    i += pair ? 2 : 1;
  }
  return spreads;
}

type AlbumPageProps = {
  page: StoryPage;
  chapterTitle: string;
  assets: StoryAlbum['assets'];
  titleId?: string;
  positionId?: string;
  resolveLocalImage?: StoryImageResolver;
  view?:
    | 'whole-note'
    | 'note-detail'
    | 'first-photo'
    | 'last-photo'
    | 'supporting'
    | 'chapter-left'
    | 'chapter-right';
  beatIndex?: number;
  groupControls?: ReactNode;
  inspectPhotos?: boolean;
};

export function renderReadingSpread(
  { start: pageIndex, facing }: ReturnType<typeof getReadingSpreads>[number],
  wide: boolean,
  renderPage: (
    index: number,
    focus?: boolean,
    view?: AlbumPageProps['view'],
    interactive?: boolean,
  ) => ReactNode,
  pages: readonly { page: StoryPage }[],
  focus = false,
) {
  if (!wide) return { left: null, right: renderPage(pageIndex, focus) };
  const { desktopSpread } = pages[pageIndex].page;
  if (desktopSpread === 'chapter') {
    return {
      left: renderPage(pageIndex, focus, 'chapter-left'),
      right: renderPage(pageIndex, false, 'chapter-right', focus),
    };
  }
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

export function renderAlbumPage({
  page,
  chapterTitle,
  assets,
  titleId,
  positionId,
  resolveLocalImage,
  view,
  beatIndex,
  groupControls,
  inspectPhotos,
}: AlbumPageProps) {
  const beat = page.beats.at(view === 'first-photo' ? 0 : (beatIndex ?? -1));
  const date = beat?.date === undefined ? page.date : beat.date;
  const dateTime =
    beat?.dateTime ?? (beat?.date === undefined ? page.dateTime : undefined);
  const chapterPage = page.desktopSpread === 'chapter';
  const left = view === 'chapter-left';
  const right = view === 'chapter-right';
  const split = beat?.leftPrints;
  const group = beat?.composition.prints;
  const supporting =
    page.beats
      .slice(0, beatIndex)
      .findLast((item) => item.composition.prints?.length)?.composition
      .prints?.[0] ?? group?.[0];
  const leftPrints =
    split === undefined && (group?.length ?? 0) <= 1
      ? supporting && [supporting]
      : group?.slice(0, split ?? 1);
  const rightPrints = group?.slice(split ?? (group.length > 1 ? 1 : 0));
  const caption = beat?.caption === undefined ? page.caption : beat.caption;
  const prints =
    page.desktopSpread === 'photo-pair' && !view
      ? [
          ...new Map(
            page.beats
              .flatMap(({ composition }) => composition.prints ?? [])
              .map((print) => [print.assetId, print]),
          ).values(),
        ]
      : view === 'supporting'
        ? beat?.composition.prints?.slice(0, 1)
        : left
          ? leftPrints
          : right
            ? rightPrints
            : group;
  const layout =
    page.desktopSpread === 'photo-pair' && !view
      ? 'pair'
      : view === 'supporting'
        ? 'single'
        : (left || right) && beat?.composition.layout !== 'artifact'
          ? (prints?.length ?? 0) > 1
            ? 'scrapbook'
            : 'single'
          : beat?.composition.layout;
  const dateLabel =
    date &&
    (dateTime ? (
      <time className={styles.date} dateTime={dateTime}>
        {date}
      </time>
    ) : (
      <span className={styles.date}>{date}</span>
    ));
  const dateIsTitle = !chapterPage && !page.title && Boolean(date);

  return (
    <article
      className={styles.leaf}
      data-story-page={page.id}
      data-chapter-page={chapterPage || undefined}
      data-beat={beat?.id}
      data-page-view={view}
      data-layout={layout}
      data-emphasize-date={beat?.emphasizeDate ?? page.emphasizeDate}
      aria-labelledby={titleId}
      aria-hidden={view === 'supporting' || undefined}
      key={page.id}
    >
      {view !== 'note-detail' &&
        view !== 'last-photo' &&
        view !== 'supporting' &&
        !right && (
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
        )}
      {prints && (
        <div className={styles.prints}>
          {prints.map((print) => {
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
                alt={view === 'note-detail' ? '' : asset.description}
                decoding="async"
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            );

            if (print.role === 'artifact' && asset.transcript) {
              const lineBreak = asset.transcript.lastIndexOf('\n');
              return (
                <figure
                  className={styles.noteMount}
                  key={asset.id}
                  data-asset={asset.id}
                  style={
                    source &&
                    ({
                      '--note-ratio': `${source.width} / ${source.height}`,
                    } as CSSProperties)
                  }
                >
                  {image}
                  {view === 'whole-note' ? (
                    <figcaption className={styles.noteMissing}>
                      Архивната бележка не е налична
                    </figcaption>
                  ) : (
                    <>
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
                    </>
                  )}
                </figure>
              );
            }

            const placeholder =
              'placeholderLabel' in asset
                ? asset.placeholderLabel
                : 'Архивният материал не е показан';
            const exposure = (
              <>
                {image}
                <span>{placeholder}</span>
              </>
            );
            return (
              <figure
                className={styles.print}
                data-role={print.role}
                data-wide-only={print.wideOnly}
                data-asset={asset.id}
                key={asset.id}
              >
                {inspectPhotos && asset.kind === 'photo' ? (
                  <StoryManualPhoto
                    source={source}
                    description={asset.description}
                    placeholder={placeholder}
                    exposureClassName={styles.exposure}
                  >
                    {exposure}
                  </StoryManualPhoto>
                ) : (
                  <div className={styles.exposure}>{exposure}</div>
                )}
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
      {caption &&
        (left
          ? split !== undefined && beat?.captionSide !== 'right'
          : !right || split === undefined || beat?.captionSide === 'right') &&
        view !== 'supporting' &&
        view !== 'first-photo' && <p className={styles.caption}>{caption}</p>}
      {groupControls}
    </article>
  );
}
