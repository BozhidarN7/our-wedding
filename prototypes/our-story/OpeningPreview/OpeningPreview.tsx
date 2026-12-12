import { isComposing } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';
import {
  type OpeningPreviewSessionOptions,
  useOpeningPreviewSession,
} from './useOpeningPreviewSession';
import styles from './OpeningPreview.module.css';
import { cinematicOpeningFixture } from '@/components/our-story/openingAlbumFixture';
import {
  AlbumArrow,
  AlbumChapterProgress,
  StoryAlbumReader,
} from '@/components/our-story/StoryAlbumReader';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import { StoryCinematicBook } from '@/components/our-story/StoryCinematicBook';
import { StoryPhotoInspection } from '@/components/our-story/StoryPhotoInspection';
import {
  getAdjacentPages,
  getTotalDuration,
} from '@/components/our-story/timeline';

type OpeningPreviewProps = Omit<OpeningPreviewSessionOptions, 'album'> & {
  album?: OpeningPreviewSessionOptions['album'];
  firstChapterNumber?: number;
};

export function OpeningPreview({
  album = cinematicOpeningFixture,
  firstChapterNumber = 1,
  clock,
  resolveLocalImage,
  resolveScore,
}: OpeningPreviewProps) {
  const { playback, music, musicStatus, timeline, scenes, snapshot, reset } =
    useOpeningPreviewSession({ album, clock, resolveLocalImage, resolveScore });
  const chapterCount = album.chapters.length;
  const chapterLabel =
    chapterCount === 1
      ? `Глава ${firstChapterNumber}`
      : `Глави ${firstChapterNumber}–${firstChapterNumber + chapterCount - 1}`;
  const previewLabel = `${chapterLabel} · Локален преглед`;
  const runtimeSeconds = Math.round(getTotalDuration(timeline) / 1000);
  const [browsing, setBrowsing] = useState(false);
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
  const chapterNumber =
    firstChapterNumber +
    Math.max(
      0,
      timeline.chapters.findIndex(({ id }) => id === interval?.chapterId),
    );
  const canGoBack = !!(adjacent && adjacent.previous);
  const canGoForward = active && (!pageId || !!(adjacent && adjacent.next));
  const outgoing =
    interval?.kind === 'page-turn'
      ? timeline.intervals.findLast(
          (item) => item.kind === 'beat' && item.endMs === interval.startMs,
        )
      : undefined;
  const sceneId = interval?.kind === 'beat' ? interval.id : outgoing?.id;
  const scene = sceneId ? scenes.get(sceneId) : undefined;
  const facingScene =
    scene &&
    (scene.desktopSpread === 'note-detail'
      ? scene
      : ([...scenes.values()].findLast(
          (candidate) =>
            candidate.prints.length > 0 &&
            candidate.interval.endMs <= scene.interval.startMs &&
            (candidate.interval.pageId !== pageId ||
              scene.desktopSpread === 'photo-pair'),
        ) ?? scene));
  const selectedPhoto = scene?.prints.find(
    (print) => print.assetId === inspection?.assetId,
  );
  const startButton = useRef<HTMLButtonElement>(null);
  const browseButton = useRef<HTMLButtonElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<React.RefObject<HTMLButtonElement | null> | null>(
    null,
  );

  useLayoutEffect(() => {
    focusTarget.current?.current?.focus({ preventScroll: true });
    focusTarget.current = null;
  }, [active, browsing]);

  function close() {
    focusTarget.current = startButton;
    reset();
  }

  if (browsing) {
    return (
      <StoryAlbumReader
        album={album}
        previewLabel={previewLabel}
        firstChapterNumber={firstChapterNumber}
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
          facingScene={facingScene}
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
                onClick={
                  playing
                    ? playback.pause
                    : completed
                      ? playback.replay
                      : playback.play
                }
              >
                {playing ? 'Пауза' : completed ? 'Отначало' : 'Продължи'}
              </Button>
              {soundControl}
            </div>
            {musicHint}
            <AlbumChapterProgress current={chapterNumber} />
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
                <AlbumArrow back /> Назад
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
                ? album === cinematicOpeningFixture
                  ? 'Край на първа глава'
                  : `Край на ${chapterCount === 1 ? 'главата' : 'главите'}`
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
            <p>
              {album.cover.introduction}
              <br />
              Прожекция: около {runtimeSeconds}&nbsp;секунди
            </p>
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
