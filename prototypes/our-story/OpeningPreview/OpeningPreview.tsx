import { isComposing } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import styles from './OpeningPreview.module.css';
import { compileStoryCompositions } from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import { cinematicOpeningFixture as album } from '@/components/our-story/openingAlbumFixture';
import {
  type PlaybackOptions,
  createStoryPlayback,
} from '@/components/our-story/playbackController';
import { createStoryMusic } from '@/components/our-story/storyMusic';
import {
  AlbumArrow,
  AlbumChapterProgress,
  StoryAlbumReader,
} from '@/components/our-story/StoryAlbumReader';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import { StoryCinematicBook } from '@/components/our-story/StoryCinematicBook';
import { StoryPhotoInspection } from '@/components/our-story/StoryPhotoInspection';
import {
  compileTimeline,
  getAdjacentPages,
  getTotalDuration,
} from '@/components/our-story/timeline';

const timeline = compileTimeline(album);
const scenes = compileStoryCompositions(album, timeline);
const runtimeSeconds = Math.round(getTotalDuration(timeline) / 1000);
const previewLabel = 'Глава 1 · Локален преглед';

type OpeningPreviewProps = Pick<PlaybackOptions, 'clock'> & {
  resolveLocalImage?: StoryImageResolver;
  resolveScore?: Parameters<typeof createStoryMusic>[2]['resolveSource'];
};

function createSession({ clock, resolveScore }: OpeningPreviewProps) {
  const playback = createStoryPlayback(timeline, { clock });
  const music = createStoryMusic(playback, timeline, {
    resolveSource: resolveScore ?? (() => undefined),
  });
  return { playback, music };
}

export function OpeningPreview({
  clock,
  resolveLocalImage,
  resolveScore,
}: OpeningPreviewProps) {
  const [{ playback, music }, setSession] = useState(() =>
    createSession({ clock, resolveScore }),
  );
  const [browsing, setBrowsing] = useState(false);
  const snapshot = useSyncExternalStore(
    playback.subscribe,
    playback.getSnapshot,
  );
  const musicStatus = useSyncExternalStore(music.subscribe, music.getStatus);
  const musicEnabled = musicStatus === 'enabled';
  const { interval, status, inspection } = snapshot;
  const active = !!interval;
  const playing = status === 'playing' || status === 'turning';
  const completed = status === 'completed';
  const turnPaused = status === 'paused' && interval?.kind === 'page-turn';
  const pageId =
    interval && interval.kind !== 'opening' ? interval.pageId : undefined;
  const pageNumber = pageId
    ? timeline.pages.findIndex(({ id }) => id === pageId) + 1
    : 0;
  const adjacent = pageId && getAdjacentPages(timeline, pageId);
  const canGoBack = completed || !!(adjacent && adjacent.previous);
  const canGoForward = active && (!pageId || !!(adjacent && adjacent.next));
  const outgoing =
    interval?.kind === 'page-turn' && !completed
      ? timeline.intervals.findLast(
          (item) => item.kind === 'beat' && item.endMs === interval.startMs,
        )
      : undefined;
  const sceneId = interval?.kind === 'beat' ? interval.id : outgoing?.id;
  const scene = sceneId ? scenes.get(sceneId) : undefined;
  const selectedPhoto = scene?.prints.find(
    (print) => print.assetId === inspection?.assetId,
  );
  const startButton = useRef<HTMLButtonElement>(null);
  const browseButton = useRef<HTMLButtonElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<React.RefObject<HTMLButtonElement | null> | null>(null);

  useEffect(() => () => playback.exit(), [playback]);

  useLayoutEffect(() => {
    focusTarget.current?.current?.focus({ preventScroll: true });
    focusTarget.current = null;
  }, [active, browsing]);

  useEffect(() => {
    if (!active || (pageId && pageId !== 'c01-p03-kiss')) return;
    for (const id of pageId ? ['a01-portrait', 'a01-cake'] : ['a01-note']) {
      const source = resolveLocalImage?.(id);
      if (!source) continue;
      const image = new Image();
      image.src = source.src;
      void image.decode?.().catch(() => {});
    }
  }, [active, pageId, resolveLocalImage]);

  function close() {
    focusTarget.current = startButton;
    playback.exit();
    setSession(createSession({ clock, resolveScore }));
  }

  if (browsing) {
    return (
      <StoryAlbumReader
        album={album}
        previewLabel={previewLabel}
        resolveLocalImage={resolveLocalImage}
        initiallyOpen
        onExit={() => {
          focusTarget.current = browseButton;
          setBrowsing(false);
        }}
      />
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      !active ||
      event.defaultPrevented ||
      isComposing(event.nativeEvent) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    switch (event.key) {
      case 'Escape':
        if (status === 'inspecting') {
          playback.closeInspection();
          playButton.current?.focus({ preventScroll: true });
        } else close();
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        if (!event.repeat) {
          if (event.key === 'ArrowLeft') playback.previousPage();
          else playback.nextPage();
        }
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  const soundControl = resolveScore && (
    <Button
      className={`${readerStyles.control} ${styles.music}`}
      aria-label="Музика"
      aria-pressed={musicEnabled}
      onClick={music.toggle}
    >
      Музика: {musicEnabled ? 'вкл.' : 'изкл.'}
    </Button>
  );
  const musicHint = (musicStatus === 'blocked' ||
    musicStatus === 'unavailable' ||
    musicStatus === 'interrupted') && (
    <p className={styles.musicHint} role="status">
      {musicStatus === 'blocked'
        ? 'Браузърът блокира звука.'
        : 'Звукът не е наличен.'}{' '}
      Натиснете отново, за да опитате.
    </p>
  );

  return (
    <main
      className={readerStyles.shell}
      data-story-opening=""
      data-story-status={status}
      data-story-interval={interval?.id}
      onKeyDown={handleKeyDown}
    >
      <header className={readerStyles.masthead}>
        <p>{album.cover.names}</p>
        <p>{previewLabel}</p>
      </header>
      <div className={`${readerStyles.desk} ${styles.desk}`}>
        {pageId && <h1 className={readerStyles.srOnly}>{album.title}</h1>}
        <StoryCinematicBook
          album={album}
          playback={playback}
          snapshot={snapshot}
          scene={scene}
          resolveLocalImage={resolveLocalImage}
        />
        {active ? (
          <div className={readerStyles.readingControls}>
            <StoryPhotoInspection
              playback={playback}
              description={selectedPhoto?.asset.description}
              revealControlsOnOpen
            />
            <div className={styles.transport}>
              <Button
                ref={playButton}
                className={readerStyles.control}
                onClick={playing ? playback.pause : completed ? playback.replay : playback.play}
              >
                {playing ? 'Пауза' : completed ? 'Отначало' : 'Продължи'}
              </Button>
              {soundControl}
            </div>
            {musicHint}
            <AlbumChapterProgress current={1} />
            <nav
              aria-label="Разлистване на албума"
              className={readerStyles.rail}
            >
              <Button
                className={readerStyles.control}
                disabled={!canGoBack}
                focusableWhenDisabled
                aria-keyshortcuts="ArrowLeft"
                onClick={playback.previousPage}
              >
                <AlbumArrow back /> {completed ? 'Към снимките' : 'Назад'}
              </Button>
              <p className={readerStyles.count} aria-hidden="true">
                {pageNumber ? String(pageNumber).padStart(2, '0') : '–'}
                <span className={readerStyles.slash}>/</span>
                {String(timeline.pages.length).padStart(2, '0')}
              </p>
              <Button
                className={readerStyles.control}
                disabled={!canGoForward}
                focusableWhenDisabled
                aria-keyshortcuts="ArrowRight"
                onClick={playback.nextPage}
              >
                Напред <AlbumArrow />
              </Button>
            </nav>
            <p
              className={
                pageNumber && !turnPaused && !completed
                  ? readerStyles.srOnly
                  : styles.message
              }
              role="status"
            >
              {completed
                ? 'Край на първа глава'
                : turnPaused
                  ? 'Обръщането е на пауза'
                  : pageNumber
                    ? `Страница ${pageNumber} от ${timeline.pages.length}`
                    : 'Отваряме албума'}
            </p>
            <Button
              className={readerStyles.exit}
              onClick={close}
              aria-keyshortcuts="Escape"
            >
              Затвори албума
            </Button>
          </div>
        ) : (
          <div className={readerStyles.entry}>
            <p>{album.cover.introduction}<br />Прожекция: около {runtimeSeconds}&nbsp;секунди</p>
            <Button
              className={`button-primary ${readerStyles.control}`}
              ref={browseButton}
              onClick={() => setBrowsing(true)}
            >
              Отвори албума <AlbumArrow />
            </Button>
            <div className={styles.transport}>
              <Button
                ref={startButton}
                onClick={() => {
                  focusTarget.current = playButton;
                  playback.start();
                }}
              >
                Преживей историята
              </Button>
              {soundControl}
            </div>
            {musicHint}
          </div>
        )}
      </div>
    </main>
  );
}
