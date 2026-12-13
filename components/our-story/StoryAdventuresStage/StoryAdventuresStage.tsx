'use client';

import {
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { getAdventuresCue, getAdventuresPose } from './adventuresPose';
import styles from './StoryAdventuresStage.module.css';
import {
  type AdventuresFrame,
  adventuresDissolve,
  adventuresFilmShots,
  getAdventuresShotIndex,
  travelWindowShot,
} from '@/components/our-story/adventuresFilm';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAsset,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

const dawnIndex = getAdventuresShotIndex(adventuresDissolve.startMs);

export type StoryAdventuresStageProps = {
  scene: StoryCompositionScene;
  assets: readonly StoryAsset[];
  playback: StoryPlayback;
  startMs: number;
  bridge: boolean;
  reducedMotion: boolean;
  inspecting: boolean;
  resolveLocalImage?: StoryImageResolver;
};

export function StoryAdventuresStage({
  scene,
  assets,
  playback,
  startMs,
  bridge,
  reducedMotion,
  inspecting,
  resolveLocalImage,
}: StoryAdventuresStageProps) {
  const field = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const position = () => (playback.getFrame()?.positionMs ?? startMs) - startMs;
  const getMembership = () => {
    if (bridge) return 'plane';
    const at = position();
    const index = getAdventuresShotIndex(at);
    const shot = adventuresFilmShots[index];
    return shot?.id === 'S04' &&
      at < adventuresDissolve.endMs &&
      !reducedMotion &&
      !inspecting
      ? 'dissolve'
      : Math.max(0, index);
  };
  const membership = useSyncExternalStore(
    playback.subscribeFrame,
    getMembership,
    getMembership,
  );
  const shot =
    membership === 'plane'
      ? travelWindowShot
      : adventuresFilmShots[membership === 'dissolve' ? dawnIndex : membership];
  const cue =
    bridge || inspecting
      ? undefined
      : getAdventuresCue(shot.startMs, shot.endMs);
  const carry = !inspecting && shot.carry;
  const dissolving = membership === 'dissolve';
  const prints: {
    plate: readonly [string, AdventuresFrame];
    role: 'primary' | 'carry' | 'outgoing';
  }[] = [{ plate: shot.primary, role: 'primary' }];
  if (carry) prints.unshift({ plate: carry, role: 'carry' });
  if (dissolving)
    prints.unshift({
      plate: adventuresFilmShots[dawnIndex - 1].primary,
      role: 'outgoing',
    });

  useLayoutEffect(() => {
    const picture = field.current;
    if (!picture) return;
    const subtitle = caption.current;
    function apply() {
      if (!picture || bridge || inspecting) return;
      const at = (playback.getFrame()?.positionMs ?? startMs) - startMs;
      const pose = getAdventuresPose(at, shot.id, reducedMotion, cue);
      if (shot.id === 'M01' || shot.id === 'M02') {
        picture.style.setProperty('--hands-scale', String(pose.handsScale));
        picture.style.setProperty('--hands-x', pose.handsX);
        picture.style.setProperty('--hands-y', pose.handsY);
      }
      if (shot.id === 'M10')
        picture.style.setProperty('--rila-scale', String(pose.rilaScale));
      if (dissolving)
        picture.style.setProperty('--dissolve', String(pose.dissolve));
      if (subtitle) {
        subtitle.style.opacity = String(pose.opacity);
        subtitle.style.visibility = pose.opacity === 0 ? 'hidden' : 'visible';
      }
    }
    apply();
    const unsubscribe = playback.subscribeFrame(apply);
    return () => {
      unsubscribe();
    };
  }, [
    bridge,
    cue,
    dissolving,
    inspecting,
    playback,
    reducedMotion,
    shot,
    startMs,
  ]);

  const matte =
    bridge || ['S01', 'S02', 'S05', 'S06', 'S07', 'S08'].includes(shot.id)
      ? 'paper'
      : shot.id.startsWith('M') || shot.id === 'W04'
        ? 'charcoal'
        : 'white';

  return (
    <article
      className={styles.stage}
      lang="bg"
      data-story-adventures-stage=""
      data-story-page={scene.interval.pageId}
      data-beat={shot.beatId}
      data-shot={shot.id}
      data-matte={matte}
      data-cue={cue?.id ?? (bridge ? 'flight' : undefined)}
      data-inspecting={inspecting || undefined}
    >
      <h2 className={styles.title}>{scene.chapterTitle}</h2>
      <div
        className={styles.field}
        ref={field}
        data-pair={!!carry || undefined}
      >
        {prints.map(({ plate: [assetId, [x, y, width, height]], role }) => {
          const asset = assets.find(({ id }) => id === assetId);
          if (!asset || asset.kind === 'audio')
            throw new Error(`Missing Adventures print: ${assetId}`);
          const image = resolveLocalImage?.(assetId);
          const ratio = image
            ? image.width / image.height
            : width >= 77
              ? 16 / 9
              : 3 / 4;
          return (
            <figure
              key={assetId}
              className={styles.print}
              data-asset={assetId}
              data-role={role}
              data-wide={ratio >= 1 || undefined}
              data-inspected={inspecting || undefined}
              data-outgoing={role === 'outgoing' || undefined}
              aria-hidden={role !== 'primary' || undefined}
              style={
                {
                  '--desktop-x': x,
                  '--desktop-y': y,
                  '--desktop-w': width,
                  '--desktop-h': height,
                  '--ratio': ratio,
                } as CSSProperties
              }
            >
              {image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={image.src}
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
              <span className={styles.placeholder}>
                {'placeholderLabel' in asset
                  ? asset.placeholderLabel
                  : 'Архивната снимка не е налична'}
              </span>
            </figure>
          );
        })}
      </div>
      {bridge ? (
        <p className={styles.caption}>
          {scene.date && <time dateTime={scene.dateTime}>{scene.date}</time>}
          {scene.caption}
        </p>
      ) : (
        cue && (
          <p className={styles.caption} ref={caption}>
            {cue.text}
          </p>
        )
      )}
    </article>
  );
}
