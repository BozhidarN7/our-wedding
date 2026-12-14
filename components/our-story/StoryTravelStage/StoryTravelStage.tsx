'use client';
import {
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import styles from './StoryTravelStage.module.css';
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
  turn?: string;
  sharedPaper?: boolean;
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
  sharedPaper,
  resolveLocalImage,
}: StoryTravelStageProps) {
  const root = useRef<HTMLElement>(null);
  const { id, startMs, chapterId } = scene.interval;
  const index = travelShots.findIndex((shot) => shot.id === id);
  const shot = travelShots[index];
  const winter = chapterId === 'c03';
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
      : shot.assetId);
  const gateway =
    !inspecting &&
    !sharedPaper &&
    (id === 'c04.window' || (winter && layer === 'single'));
  const source = resolveLocalImage?.(primary);
  const under = turn === 'c03.turn' ? 'a04-window' : undefined;
  const cue =
    shot &&
    travelCues.find(
      ([from, to]) => from - 120 < shot.endMs && to + 120 > shot.startMs,
    );
  const full = inspecting;
  const date =
    full || id === 'c04.window' || cue === travelCues[7]
      ? scene.date
      : undefined;
  const caption = full ? scene.caption : cue?.[2];
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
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
      const { paper, angle, close } = travelPose(id, local, still);
      const style = node.style;
      style.setProperty(
        '--paper',
        String(inspecting || sharedPaper ? 0 : paper),
      );
      node.toggleAttribute(
        'data-settled',
        !inspecting && !sharedPaper && paper === 1,
      );
      style.setProperty('--turn', (sharedPaper ? 0 : angle) + 'deg');
      style.setProperty(
        '--shade',
        String(Math.sin((angle * Math.PI) / 180) * 0.22),
      );
      style.setProperty('--close', String(close));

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
      unsubscribe();
    };
  }, [
    cue,
    full,
    id,
    index,
    inspecting,
    playback,
    sharedPaper,
    shot,
    startMs,
    still,
  ]);

  function print(assetId: string, role: 'primary' | 'edge' | 'under') {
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
      data-inspecting={inspecting || undefined}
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
                  {layer === 'edge' &&
                    print(travelShots[index - 1].assetId, 'edge')}
                  {print(assetId, incoming ? 'under' : 'primary')}
                </div>
                {!incoming && (
                  <div className={styles.back} aria-hidden="true"></div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {caption && <p>{caption}</p>}
    </article>
  );
}
