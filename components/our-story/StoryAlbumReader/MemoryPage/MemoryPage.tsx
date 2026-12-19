import type { CSSProperties } from 'react';
import { type MemorySpread, memorySpreads } from '../memorySpreads';
import { usePrintLift } from './usePrintLift';
import styles from './MemoryPage.module.css';
import { WeddingCountdown } from '@/components/invitation/WeddingCountdown';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';

type Props = {
  spread: MemorySpread;
  right: boolean;
  assets: StoryAlbum['assets'];
  resolve?: StoryImageResolver;
  title: string;
  titleId?: string;
  positionId?: string;
  interactive: boolean;
};

export function MemoryPage({
  spread,
  right,
  assets,
  resolve,
  title,
  titleId,
  positionId,
  interactive,
}: Props) {
  const number = memorySpreads.indexOf(spread) * 2 + (right ? 2 : 1);
  const { dialog, lift, animate } = usePrintLift();
  const showCaption = right === (spread.captionSide === 'right');
  const date = spread.date && (
    <time dateTime={spread.date.dateTime}>{spread.date.label}</time>
  );
  return (
    <article
      className={styles.page}
      data-memory={spread.id}
      data-right={right || undefined}
      aria-label={`Страница ${number}`}
      id={titleId}
      tabIndex={titleId ? -1 : undefined}
      aria-describedby={positionId}
    >
      {!right && spread.chapter && (
        <header>
          <small>Глава {spread.chapter}</small>
          <h2>{title}</h2>
          {date}
        </header>
      )}
      {!right && spread.dedication && (
        <div className={styles.dedication}>
          {spread.dedication.map((line) => {
            const [before, date, after] = line.split(/(\d+ май \d{4})/);
            return (
              <p key={line}>
                {before}
                <strong>{date}</strong>
                {after}
              </p>
            );
          })}
        </div>
      )}
      {right && spread.endpaper && (
        <div className={styles.mount}>
          <WeddingCountdown mounted />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </div>
      )}
      {!right && spread.heading && (
        <h3>
          {spread.heading}
          {date}
        </h3>
      )}
      {!right && spread.endpaper && (
        <h2 className={styles.closing}>{spread.closing}</h2>
      )}
      {!right && !spread.endpaper && spread.closing && (
        <div className={styles.closing}>{spread.closing}</div>
      )}
      {(right ? spread.right : spread.left).map(
        ([id, mount, box, narrow, location]) => {
          const asset = assets.find((a) => a.id === id);
          if (!asset || asset.kind === 'audio') return null;
          const source = resolve?.(id);
          const ratio = source ? source.width / source.height : 1;
          const [x, y, w, h, angle] = box;
          const [nx, ny, nw, nh, na] = narrow ?? box;
          return (
            <button
              key={id}
              type="button"
              data-asset={id}
              data-location={location}
              disabled={!interactive}
              aria-label={`Разгледай снимката: ${asset.description}${location ? ' ' + location : ''}`}
              className={`${styles.print} ${styles[mount]}`}
              style={
                {
                  aspectRatio: ratio,
                  '--ratio': ratio,
                  '--x': x + '%',
                  '--y': y + '%',
                  '--w': w + 'cqw',
                  '--h': h + 'cqh',
                  '--a': angle + 'deg',
                  '--nx': nx + '%',
                  '--ny': ny + '%',
                  '--nw': nw + 'cqw',
                  '--nh': nh + 'cqh',
                  '--na': na + 'deg',
                } as CSSProperties
              }
              onClick={(e) => lift(e.currentTarget)}
            >
              {source && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={source.src}
                  width={source.width}
                  height={source.height}
                  alt={asset.description}
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
              )}
              <span>Архивната снимка не е налична</span>
            </button>
          );
        },
      )}
      {showCaption && spread.caption && <p>{spread.caption}</p>}
      {right && spread.id === 'beginning' && (
        <blockquote>
          {assets.map((a) =>
            a.id === 'a01-note' && a.kind === 'artifact' ? a.transcript : null,
          )}
        </blockquote>
      )}
      <sup aria-hidden="true">{number}</sup>
      <dialog
        ref={dialog}
        className={styles.detail}
        data-story-photo-detail=""
        aria-label="Преглед на снимката"
        onCancel={(e) => {
          e.preventDefault();
          animate(true);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) animate(true);
        }}
      >
        <figure />
        <button type="button" onClick={() => animate(true)}>
          Затвори снимката
        </button>
      </dialog>
    </article>
  );
}
