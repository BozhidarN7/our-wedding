'use client';

import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
} from 'react';
import styles from './StoryProposalStage.module.css';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import {
  proposalAnniversaryLines,
  proposalClose,
  proposalHandsMs,
  proposalMemories,
  proposalPhotoId,
  proposalRevealMs,
  proposalRingFocalPoint,
} from '@/components/our-story/proposalChapter';

type StoryProposalStageProps = {
  album: Pick<StoryAlbum, 'assets'>;
  book: RefObject<HTMLDivElement | null>;
  playback: StoryPlayback;
  scene: StoryCompositionScene;
  reducedMotion: boolean;
  settled: boolean;
  selectedPhotoId?: string;
  closing: boolean;
  film?: ReactNode;
  atmosphere?: ReactNode;
  resolveLocalImage?: StoryImageResolver;
};

function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

export function StoryProposalStage({
  album,
  book,
  playback,
  scene,
  reducedMotion,
  settled,
  selectedPhotoId,
  closing,
  film,
  atmosphere,
  resolveLocalImage,
}: StoryProposalStageProps) {
  const stage = useRef<HTMLElement>(null);
  const shot = proposalMemories.get(scene.interval.id);
  const opening = shot?.phase === 'portal' && !settled;
  const portal = opening && !reducedMotion;
  const still = reducedMotion || settled;
  const hero = !shot;
  const date = hero && !!scene.date;
  const phase = closing ? 'close' : (shot?.phase ?? (date ? 'ring' : 'reveal'));
  const primary = scene.prints[0].asset;
  const layers = still ? [] : (shot?.layers ?? []);
  const shots = [
    ...layers,
    {
      assetId: primary.id,
      slot: still && !hero ? 'center' : (shot?.slot ?? 'center'),
      tier: shot?.tier ?? 'hero',
      age: 0,
    },
  ];

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    let lastPosition: number | undefined;
    const portalBook = opening ? book.current : null;

    function applyFrame() {
      const frame = playback.getFrame();
      if (!element || !frame) return;
      if (
        closing
          ? frame.interval.id !== proposalClose.id
          : !still && frame.interval.id !== scene.interval.id
      )
        return;
      if (frame.positionMs === lastPosition) return;
      lastPosition = frame.positionMs;
      const elapsed = frame.elapsedMs;
      const reducedOpening =
        reducedMotion && opening && frame.interval.id === scene.interval.id;
      const portalProgress = portal
        ? ease((elapsed - 620) / 1520)
        : reducedOpening
          ? Number(elapsed >= 900)
          : 1;
      const arrival =
        shot?.phase === 'montage' && shot.slot === 'wide'
          ? 1
          : ease(elapsed / (shot?.phase === 'field' ? 230 : 165));
      const quiet = shot?.caption && shot.phase === 'convergence';
      const reducedQuiet = reducedMotion && !settled && quiet && elapsed >= 420;
      const visibility = still
        ? reducedOpening
          ? portalProgress
          : Number(!reducedQuiet)
        : closing
          ? 1 - ease(elapsed / 320)
          : hero
            ? date
              ? 1
              : ease(elapsed / proposalRevealMs)
            : quiet
              ? 1 - ease((elapsed - 350) / 560)
              : portal
                ? Number(elapsed >= 620)
                : arrival;
      const caption = closing
        ? 1
        : date
          ? still
            ? 1
            : ease(elapsed / 390)
          : still
            ? Number(reducedQuiet || (reducedOpening && elapsed >= 900))
            : portal
              ? ease((elapsed - 1000) / 470) *
                (1 - ease((elapsed - 2050) / 350))
              : quiet
                ? ease((elapsed - 310) / 360) *
                  (1 - ease((elapsed - 1120) / 280))
                : 0;
      const ring = still
        ? 0
        : date
          ? 1
          : ease((elapsed - 620) / (proposalHandsMs - 620));
      const travel =
        still || hero || portal ? 0 : ease(elapsed / (shot?.durationMs ?? 1));
      const camera = shot?.phase === 'convergence' ? 0 : travel;
      const properties = {
        '--portal': portalProgress,
        '--title': portal
          ? ease((portalProgress - 0.72) / 0.28)
          : portalProgress,
        '--picture': visibility,
        '--caption': caption,
        '--arrival': arrival,
        '--ring': ring,
        '--travel': camera,
        '--stage-opacity': closing && !reducedMotion ? visibility : 1,
      };

      portalBook?.style.setProperty(
        '--portal-print',
        elapsed < 620 ? '1' : '0',
      );
      for (const [property, value] of Object.entries(properties)) {
        const text = value.toFixed(4);
        if (element.style.getPropertyValue(property) !== text)
          element.style.setProperty(property, text);
      }
    }

    function measurePortal() {
      const origin = book.current?.querySelector(
        '[data-story-side="right"] figure',
      );
      const bounds = origin?.getBoundingClientRect();
      if (!element || !bounds?.width || !bounds.height) return;
      element.style.setProperty(
        '--origin-x',
        `${bounds.left + bounds.width / 2}px`,
      );
      element.style.setProperty(
        '--origin-y',
        `${bounds.top + bounds.height / 2}px`,
      );
      element.style.setProperty('--origin-width', `${bounds.width}px`);
    }

    if (portal) {
      measurePortal();
      window.addEventListener('resize', measurePortal);
    }
    const unsubscribe = playback.subscribeFrame(applyFrame);
    applyFrame();
    return () => {
      portalBook?.style.removeProperty('--portal-print');
      if (portal) window.removeEventListener('resize', measurePortal);
      unsubscribe();
    };
  }, [
    book,
    closing,
    date,
    hero,
    opening,
    playback,
    portal,
    reducedMotion,
    scene.interval.id,
    settled,
    shot,
    still,
  ]);

  return (
    <article
      ref={stage}
      className={styles.stage}
      data-story-proposal-stage={phase}
      data-story-page={scene.interval.pageId}
      data-story-side="right"
      data-beat={scene.interval.id}
      data-transition={scene.transition}
      data-portal={portal || undefined}
      data-still={still || undefined}
      data-hero={hero || undefined}
      data-caption={date || undefined}
      aria-hidden={closing || undefined}
    >
      <div className={styles.atmosphere} aria-hidden="true">
        {atmosphere}
        {shot && !still && !closing && film}
      </div>
      <h2 className={styles.title}>{scene.chapterTitle}</h2>
      <div className={styles.camera}>
        {shots.map(({ assetId, slot, tier, age }) => {
          const asset = album.assets.find(({ id }) => id === assetId);
          if (!asset || asset.kind === 'audio' || asset.approval === 'rejected')
            return null;
          const source = resolveLocalImage?.(assetId);
          const isHero = assetId === proposalPhotoId;
          const aspect = source ? source.width / source.height : 4 / 3;
          const style = {
            '--aspect': aspect,
            '--depth': age,
            '--focus-x': `${proposalRingFocalPoint.x}%`,
            '--focus-y': `${proposalRingFocalPoint.y}%`,
          } as CSSProperties;
          return (
            <figure
              key={assetId}
              className={styles.plane}
              style={style}
              data-asset={assetId}
              data-slot={slot}
              data-tier={tier}
              data-memory-layer={age || undefined}
              data-proposal-hero={isHero || undefined}
              data-inspected={selectedPhotoId === assetId || undefined}
              aria-hidden={age > 0 || undefined}
            >
              <div className={styles.exposure}>
                <span>
                  {'placeholderLabel' in asset
                    ? asset.placeholderLabel
                    : 'Архивната снимка не е налична'}
                </span>
                {source && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={source.src}
                    width={source.width}
                    height={source.height}
                    alt={asset.description}
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                )}
              </div>
            </figure>
          );
        })}
      </div>
      {(date || shot?.caption) && (
        <div className={date ? styles.dateConnection : styles.fragment}>
          {date ? (
            <>
              <time dateTime={scene.dateTime}>{scene.date}</time>
              <p>
                <span>{proposalAnniversaryLines[0]}</span>{' '}
                <span>{proposalAnniversaryLines[1]}</span>
              </p>
            </>
          ) : (
            (!still ||
              opening ||
              (shot?.phase === 'convergence' && !settled)) && (
              <p>{shot?.caption}</p>
            )
          )}
        </div>
      )}
    </article>
  );
}
