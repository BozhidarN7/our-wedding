'use client';
import {
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import styles from './StoryTravelStage.module.css';
import reader from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import leaf from '@/components/our-story/StoryPageTurn/StoryPageTurn.module.css';
import {
  readable,
  travelCues,
  travelPose,
  travelShots,
} from '@/components/our-story/travelFilm';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAsset,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

export type StoryTravelStageProps = {
  scene: StoryCompositionScene;
  assets: readonly StoryAsset[];
  playback: StoryPlayback;
  inspecting: boolean;
  selected?: string;
  reducedMotion: boolean;
  landing?: StoryCompositionScene;
  turn?: string;
  resolveLocalImage?: StoryImageResolver;
};

export function StoryTravelStage({
  scene,
  assets,
  playback,
  inspecting,
  selected,
  reducedMotion,
  turn,
  landing,
  resolveLocalImage,
}: StoryTravelStageProps) {
  const root = useRef<HTMLElement>(null);
  const { id, startMs, chapterId } = scene.interval;
  const index = travelShots.findIndex((shot) => shot.id === id);
  const shot = travelShots[index];
  const winter = chapterId === 'c03';
  const home = chapterId === 'c05';
  const still = inspecting || reducedMotion;
  const elapsed = () => (playback.getFrame()?.positionMs ?? startMs) - startMs;
  const membership = () =>
    winter && elapsed() < 1250
      ? 'W07'
      : !still && shot?.overlap && elapsed() < shot.overlap
        ? 'edge'
        : 'single';
  const layer = useSyncExternalStore(
    playback.subscribeFrame,
    membership,
    membership,
  );
  const primary =
    selected ??
    (winter
      ? layer === 'W07'
        ? 'a04-snowman-2025'
        : 'a04-snowman-2026'
      : home
        ? 'a05-kitchen-before'
        : shot.assetId);
  const gateway =
    !inspecting &&
    (id === 'c04.window' ||
      id === 'c04.venice' ||
      id === 'c05.kitchen-before' ||
      (winter && layer === 'single'));
  const bound = gateway && (home || id === 'c04.venice');
  const source = resolveLocalImage?.(primary);
  const under =
    turn === 'c03.turn'
      ? 'a04-window'
      : turn === 'c04.turn'
        ? 'a05-kitchen-before'
        : undefined;
  const cue =
    shot &&
    travelCues.find(
      ([from, to]) => from - 120 < shot.endMs && to + 120 > shot.startMs,
    );
  const full = inspecting || home;
  const date =
    full || id === 'c04.window' || cue === travelCues[7]
      ? scene.date
      : undefined;
  const caption = full ? scene.caption : cue?.[2];
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const shell = bound
      ? node.closest<HTMLElement>('[data-story-opening]')
      : null;
    const time = node.querySelector('time');
    const line = node.querySelector('p');
    function show(el: HTMLElement | null, opacity: number) {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.visibility = opacity ? 'visible' : 'hidden';
    }
    const apply = () => {
      const local = (playback.getFrame()?.positionMs ?? startMs) - startMs;
      const at = local + (shot?.startMs ?? 0);
      const { paper, angle, close, rooms } = travelPose(id, local, still);
      const style = node.style;
      if (shell) {
        const desk = Math.min(1, Math.max(0, (paper - 0.12) / 0.74));
        shell.style.setProperty('--album-return', String(desk));
        shell.toggleAttribute('data-album-light', desk >= 0.55);
      }
      style.setProperty('--paper', String(inspecting ? 0 : paper));
      node.toggleAttribute('data-settled', !inspecting && paper === 1);
      style.setProperty('--turn', angle + 'deg');
      style.setProperty(
        '--shade',
        String(Math.sin((angle * Math.PI) / 180) * 0.22),
      );
      style.setProperty('--close', String(close));
      style.setProperty('--rooms', String(rooms));
      if (shot?.overlap)
        style.setProperty(
          '--edge',
          String(Math.max(0, 1 - local / shot.overlap)),
        );
      const alpha = full ? 1 : cue ? readable(at, cue[0], cue[1], still) : 0;
      show(line, alpha);
      show(
        time,
        full ? 1 : index === 0 ? readable(at, 150, 2000, still) : alpha,
      );
    };
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      shell?.style.removeProperty('--album-return');
      shell?.removeAttribute('data-album-light');
      unsubscribe();
    };
  }, [bound, cue, full, id, index, inspecting, playback, shot, startMs, still]);

  function paper(picture: StoryCompositionScene, side: 'left' | 'right') {
    const face = side === 'left' ? styles.facing : styles.page;
    return (
      <div
        className={leaf.paper + ' ' + face}
        data-book-side={side}
        aria-hidden="true"
      >
        <div className={styles.inscription}>
          <div className={reader.leafHeading}>
            <strong data-title={picture.chapterTitle} />
            <div className={reader.date} data-date={picture.date} />
          </div>
          <div className={styles.letter} data-caption={picture.caption} />
        </div>
      </div>
    );
  }

  function print(assetId: string, role: 'primary' | 'edge' | 'under' | 'room') {
    const asset = assets.find((asset) => asset.id === assetId);
    if (!asset || asset.kind === 'audio')
      throw new Error('Missing film print ' + assetId);
    const image = assetId === primary ? source : resolveLocalImage?.(assetId);
    return (
      <figure
        key={assetId}
        data-asset={assetId}
        data-inspected={inspecting || undefined}
        data-role={role}
        aria-hidden={role === 'under' || role === 'edge' || undefined}
        data-outgoing={role === 'edge' || role === 'under' || undefined}
        style={
          {
            '--ratio': image ? image.width / image.height : 0.75,
          } as CSSProperties
        }
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt={asset.description}
            width={image.width}
            height={image.height}
            decoding="async"
            onLoad={({ currentTarget: img }) => {
              const ready = () => {
                img.dataset.ready = '';
              };
              if (img.decode)
                void img.decode().then(ready, () => {
                  img.hidden = true;
                });
              else ready();
            }}
            onError={({ currentTarget }) => {
              currentTarget.hidden = true;
            }}
          />
        )}
        <span>Архивната снимка не е налична</span>
      </figure>
    );
  }
  return (
    <article
      ref={root}
      lang="bg"
      className={styles.stage}
      data-story-travel-stage=""
      data-story-optical-stage=""
      data-story-page={scene.interval.pageId}
      data-beat={id}
      data-shot={winter ? (layer === 'W07' ? 'W07' : 'W08') : id}
      data-frame={
        inspecting ? 'X' : layer === 'W07' ? 'W' : (shot?.frame ?? 'T')
      }
      data-matte={winter ? 'white' : 'charcoal'}
      data-inspecting={inspecting || undefined}
      data-home={home || undefined}
      data-binding={bound || undefined}
      data-turn={turn}
    >
      <h2>{scene.chapterTitle}</h2>
      {date && <time dateTime={scene.dateTime}>{date}</time>}
      <div className={styles.field}>
        <div
          className={styles.book}
          data-gateway={gateway || undefined}
          style={
            {
              '--ratio': source ? source.width / source.height : 0.75,
            } as CSSProperties
          }
        >
          {bound && (
            <div className={styles.binding} aria-hidden="true">
              <div className={reader.book} data-album-binding="">
                <div className={styles.stacks}>
                  <div className={leaf.stack + ' ' + leaf.leftStack} />
                  <div className={leaf.stack + ' ' + leaf.rightStack} />
                </div>
              </div>
              {paper(scene, 'left')}
            </div>
          )}
          {/* Promote the decoded underleaf in place when its chapter lands. */}
          {[...(under && !still ? [under] : []), primary].map((assetId) => {
            const incoming = assetId === under;
            return (
              <div
                key={assetId}
                className={incoming ? styles.under : styles.sheet}
                aria-hidden={incoming || undefined}
              >
                <div className={styles.front}>
                  {bound &&
                    paper(incoming && landing ? landing : scene, 'right')}
                  {layer === 'edge' &&
                    print(travelShots[index - 1].assetId, 'edge')}
                  {print(assetId, incoming ? 'under' : 'primary')}
                </div>
                {!incoming && (
                  <div className={styles.back} aria-hidden="true">
                    {bound && landing && paper(landing, 'left')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {home &&
          !inspecting &&
          scene.prints
            .filter((p) => p.role === 'supporting')
            .map((p) => print(p.assetId, 'room'))}
      </div>
      {caption && <p>{caption}</p>}
    </article>
  );
}
