import { Button } from '@ui-sdk/react/button';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  compositionPreviewFixture,
  resolvePreviewImage,
} from './compositionFixture';
import styles from './CompositionPreview.module.css';
import { compileStoryCompositions } from '@/components/our-story/composition';
import { createStoryPlayback } from '@/components/our-story/playbackController';
import { createStoryMusic } from '@/components/our-story/storyMusic';
import { StoryPageComposition } from '@/components/our-story/StoryPageComposition';
import { StoryPhotoInspection } from '@/components/our-story/StoryPhotoInspection';
import {
  compileTimeline,
  getAdjacentPages,
  getTotalDuration,
} from '@/components/our-story/timeline';

const timeline = compileTimeline(compositionPreviewFixture);
const scenes = compileStoryCompositions(compositionPreviewFixture, timeline);
const firstBeatMs = timeline.pages[0].startMs;
const durationMs = getTotalDuration(timeline);

type CompositionPreviewProps = {
  resolveScore?: Parameters<typeof createStoryMusic>[2]['resolveSource'];
};

export function CompositionPreview({ resolveScore }: CompositionPreviewProps) {
  const [playback] = useState(() => createStoryPlayback(timeline));
  const [music] = useState(() =>
    createStoryMusic(playback, timeline, {
      resolveSource: resolveScore ?? (() => undefined),
    }),
  );
  const musicStatus = useSyncExternalStore(music.subscribe, music.getStatus);
  const musicEnabled = musicStatus === 'enabled';
  const musicHint =
    musicStatus === 'blocked'
      ? 'Браузърът блокира звука. Натиснете отново, за да опитате.'
      : musicStatus === 'unavailable' || musicStatus === 'interrupted'
        ? 'Звукът спря. Натиснете отново, за да опитате.'
        : '';
  const [{ initialScene, initialPosition }] = useState(() => {
    const params = new URLSearchParams(location.search);
    const initialScene =
      scenes.get(params.get('beat') ?? '') ?? scenes.get('c01-p01-note.read')!;
    const offset = params.has('ms')
      ? Math.max(0, Number(params.get('ms')) || 0)
      : initialScene.revealMs;
    return {
      initialScene,
      initialPosition: Math.min(
        initialScene.interval.endMs - 1,
        initialScene.interval.startMs + offset,
      ),
    };
  });
  const { inspection, interval, showSettledBeat, status } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot);
  const slider = useRef<HTMLInputElement>(null);
  const outgoing =
    interval?.kind === 'page-turn' &&
    timeline.intervals.findLast(
      (item) => item.kind === 'beat' && item.endMs <= interval.startMs,
    );
  const scene =
    (outgoing
      ? scenes.get(outgoing.id)
      : interval && scenes.get(interval.id)) ?? initialScene;
  const playing = status === 'playing' || status === 'turning';
  const playbackLabel = playing
    ? 'Пауза'
    : status === 'idle'
      ? 'Пусни'
      : status === 'completed'
        ? 'Отначало'
        : 'Продължи';
  const adjacent = getAdjacentPages(timeline, scene.interval.pageId);
  const selectedPrint = scene.prints.find(
    ({ assetId }) => assetId === inspection?.assetId,
  );

  useEffect(() => {
    const stop = playback.subscribeFrame(() => {
      const frame = playback.getFrame();
      if (frame && slider.current)
        slider.current.value = String(Math.round(frame.positionMs));
    });
    return () => {
      stop();
      playback.exit();
    };
  }, [playback]);

  function seek(position: number) {
    if (status === 'idle') playback.start();
    playback.pause();
    playback.seek(position);
  }

  function togglePlayback() {
    if (playing) {
      playback.pause();
    } else {
      if (status === 'idle') {
        playback.start();
        playback.seek(initialPosition);
      } else if (status === 'completed') {
        playback.seek(firstBeatMs);
      }
      playback.play();
    }
  }

  function navigate(direction: 'previous' | 'next') {
    if (status === 'idle') seek(initialPosition);
    if (direction === 'previous') playback.previousPage();
    else playback.nextPage();
  }

  return (
    <main className={styles.preview}>
      <h1>Кинематографичен макет</h1>
      <div className={styles.spread}>
        <StoryPageComposition
          scene={scene}
          positionMs={outgoing ? scene.interval.endMs : initialPosition}
          playback={playback}
          selectedPhotoId={selectedPrint?.assetId}
          inspecting={status === 'inspecting'}
          showSettledBeat={showSettledBeat}
          resolveImage={resolvePreviewImage}
        />
      </div>
      <div className={styles.controls}>
        <nav aria-label="Управление на албума" className={styles.player}>
          <Button
            disabled={!adjacent?.previous}
            focusableWhenDisabled
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              navigate('previous');
            }}
          >
            Предишна страница
          </Button>
          <Button
            id="play-composition"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              togglePlayback();
            }}
          >
            {playbackLabel}
          </Button>
          <Button
            disabled={!adjacent?.next}
            focusableWhenDisabled
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              navigate('next');
            }}
          >
            Следваща страница
          </Button>
        </nav>
        <StoryPhotoInspection
          playback={playback}
          description={selectedPrint?.asset.description}
        />
        {resolveScore && (
          <div className={styles.music}>
            <Button
              aria-label="Музика"
              aria-pressed={musicEnabled}
              onClick={music.toggle}
            >
              Музика: {musicEnabled ? 'вкл.' : 'изкл.'}
            </Button>
            <span aria-live="polite">{musicHint}</span>
          </div>
        )}
        <div className={styles.debug}>
          <select
            aria-label="Такт от макета"
            value={scene.interval.id}
            onChange={(event) => {
              const selected = scenes.get(event.target.value);
              if (selected)
                seek(
                  Math.min(
                    selected.interval.endMs - 1,
                    selected.interval.startMs + selected.revealMs,
                  ),
                );
            }}
          >
            {Array.from(scenes.values(), (item, index) => (
              <option key={item.interval.id} value={item.interval.id}>
                {index + 1}. {item.title ?? item.date ?? item.chapterTitle}
              </option>
            ))}
          </select>
          <input
            ref={slider}
            type="range"
            min={firstBeatMs}
            max={durationMs}
            defaultValue={initialPosition}
            aria-label="Позиция в макета"
            onChange={(event) => seek(event.target.valueAsNumber)}
          />
        </div>
      </div>
    </main>
  );
}
