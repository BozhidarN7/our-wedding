import { Button } from '@ui-sdk/react/button';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  type StoryExperienceSessionOptions,
  useStoryExperienceSession,
} from './useStoryExperienceSession';
import { StorySoundControl } from './StorySoundControl';
import styles from './StoryExperience.module.css';
import { handleStoryKeys } from './handleStoryKeys';
import { StoryCoverEntrance } from './StoryCoverEntrance';
import {
  type AlbumExit,
  StoryAlbumExit,
  getAlbumExit,
} from '@/components/our-story/StoryAlbumExit';
import { StoryHomeStage } from '@/components/our-story/StoryHomeStage';
import { StoryTravelStage } from '@/components/our-story/StoryTravelStage';
import { cinematicOpeningFixture } from '@/components/our-story/openingAlbumFixture';
import {
  AlbumArrow,
  AlbumChapterProgress,
  StoryAlbumReader,
  StoryBrowseButton,
} from '@/components/our-story/StoryAlbumReader';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';
import { StoryAdventuresStage } from '@/components/our-story/StoryAdventuresStage';
import { StoryAtmosphere } from '@/components/our-story/StoryAtmosphere';
import { StoryCinematicBook } from '@/components/our-story/StoryCinematicBook';
import {
  getAdjacentPages,
  getTotalDuration,
} from '@/components/our-story/timeline';

type StoryExperienceProps = Omit<StoryExperienceSessionOptions, 'album'> & {
  album?: StoryExperienceSessionOptions['album'];
  firstChapterNumber?: number;
  guestLabel?: string;
  initiallyManual?: boolean;
};

export function StoryExperience({
  album = cinematicOpeningFixture,
  firstChapterNumber = 1,
  guestLabel,
  initiallyManual = false,
  ...options
}: StoryExperienceProps) {
  const {
    playback,
    atmosphere,
    music,
    musicStatus,
    musicMessage,
    timeline,
    book,
    chapterPages,
    snapshot: { interval, status },
    reset,
    restartChapter,
    opticalStage,
    travelStage,
    homeStage,
    paperStage: handoff,
    pausedMessage,
  } = useStoryExperienceSession({ album, ...options });
  const chapterCount = album.chapters.length;
  const previewLabel =
    guestLabel ??
    (chapterCount === 1
      ? `Глава ${firstChapterNumber} · Локален преглед`
      : `Глави ${firstChapterNumber}–${firstChapterNumber + chapterCount - 1} · Локален преглед`);
  const runtimeSeconds = Math.round(getTotalDuration(timeline) / 1000);
  const [browsing, setBrowsing] = useState<DOMRectReadOnly | null | undefined>(
    initiallyManual ? null : undefined,
  );
  const [exit, setExit] = useState<AlbumExit>();
  const immersive = !!(opticalStage || travelStage || homeStage);
  const active = !!interval;
  const playing = status === 'playing' || status === 'turning';
  const completed = status === 'completed';
  const pageId = interval?.kind !== 'opening' ? interval?.pageId : undefined;
  const pageNumber = timeline.pages.findIndex(({ id }) => id === pageId) + 1;
  const adjacent = pageId ? getAdjacentPages(timeline, pageId) : null;
  const chapterIndex = timeline.chapters.findIndex(
    ({ id }) => id === interval?.chapterId,
  );
  const atClosing = interval?.kind === 'page-turn' && !interval.toPageId;
  const startButton = useRef<HTMLButtonElement>(null);
  const browseButton = useRef<HTMLButtonElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<React.RefObject<HTMLButtonElement | null>>(null);

  useLayoutEffect(() => {
    if (exit) return;
    focusTarget.current?.current?.focus({ preventScroll: true });
    focusTarget.current = null;
  }, [active, browsing, exit]);

  function close() {
    focusTarget.current = startButton;
    reset();
  }

  if (browsing !== undefined) {
    return (
      <StoryAlbumReader
        album={album}
        previewLabel={previewLabel}
        invitationHref={guestLabel ? '/' : undefined}
        firstChapterNumber={firstChapterNumber}
        resolveLocalImage={options.resolveLocalImage}
        initiallyOpen
        initialChapterId={options.initialChapterId}
        initialCoverBounds={browsing ?? undefined}
        onExit={() => {
          focusTarget.current = browseButton;
          setBrowsing(undefined);
        }}
      />
    );
  }

  const soundControl = options.resolveScore && (
    <StorySoundControl
      enabled={musicStatus === 'enabled'}
      onToggle={music.toggle}
    />
  );
  const musicHint = musicMessage && (
    <p className={styles.musicHint} role="status">
      {musicMessage}
    </p>
  );

  const quietPicture = book.previewOpening || immersive;
  const hideStatus =
    status === 'preparing' ||
    quietPicture ||
    (pageNumber && (atClosing || (!pausedMessage && !completed)));
  return (
    <main
      className={readerStyles.shell}
      data-story-opening=""
      data-story-status={status}
      data-story-interval={interval?.id}
      onKeyDown={(event) => {
        if (active && !exit) handleStoryKeys(event, playback, close);
      }}
    >
      {atmosphere && <StoryAtmosphere {...atmosphere} />}
      <header className={readerStyles.masthead}>
        <p>{album.cover.names}</p>
        <p>{previewLabel}</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- protected reader uses document navigation */}
        {guestLabel && <a href="/">Обратно към поканата</a>}
      </header>
      <StoryCoverEntrance book={book} previewLabel={previewLabel} />
      <div className={`${readerStyles.desk} ${styles.desk}`} inert={!!exit}>
        {pageId && !homeStage && (
          <h1 className={readerStyles.srOnly}>{album.title}</h1>
        )}
        {homeStage ? (
          <StoryHomeStage {...homeStage} />
        ) : travelStage ? (
          <StoryTravelStage {...travelStage} />
        ) : opticalStage ? (
          <StoryAdventuresStage {...opticalStage} />
        ) : (
          <StoryCinematicBook {...book} />
        )}
        {handoff && <StoryHomeStage {...handoff} />}
        {active ? (
          <div
            className={`${readerStyles.readingControls} ${styles.cinemaControls}`}
          >
            <AlbumChapterProgress
              current={firstChapterNumber + Math.max(0, chapterIndex)}
              chapters={chapterPages ? album.chapters : undefined}
              firstChapterNumber={firstChapterNumber}
              onSelect={restartChapter}
            />
            <div className={readerStyles.controlRow}>
              <div className={styles.transport}>
                <Button
                  ref={playButton}
                  className={readerStyles.control}
                  disabled={status === 'preparing'}
                  focusableWhenDisabled
                  onClick={
                    playing
                      ? playback.pause
                      : completed
                        ? playback.replay
                        : playback.play
                  }
                >
                  {status === 'preparing'
                    ? 'Зареждаме снимките…'
                    : playing
                      ? 'Пауза'
                      : completed
                        ? 'Отначало'
                        : 'Продължи'}
                </Button>
                {soundControl}
              </div>
              <nav
                aria-label="Разлистване на албума"
                className={readerStyles.rail}
              >
                <Button
                  className={readerStyles.control}
                  disabled={!adjacent?.previous && !(completed && atClosing)}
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
                  disabled={!!pageId && !adjacent?.next}
                  focusableWhenDisabled
                  aria-keyshortcuts="ArrowRight"
                  onClick={playback.nextPage}
                >
                  Напред <AlbumArrow />
                </Button>
              </nav>
              <Button
                className={readerStyles.exit}
                onClick={(event) => {
                  const motion = getAlbumExit(
                    event.currentTarget,
                    completed && atClosing,
                    true,
                  );
                  if (!motion) return close();
                  playback.pause();
                  setExit(motion);
                }}
                aria-keyshortcuts="Escape"
              >
                Затвори албума
              </Button>
            </div>
            {musicHint}
            <p
              className={hideStatus ? readerStyles.srOnly : styles.message}
              role="status"
            >
              {status === 'preparing'
                ? 'Зареждаме снимките…'
                : completed
                  ? album === cinematicOpeningFixture
                    ? 'Край на първа глава'
                    : `Край на ${chapterCount === 1 ? 'главата' : 'главите'}`
                  : (pausedMessage ??
                    (pageNumber
                      ? `Страница ${pageNumber} от ${timeline.pages.length}`
                      : 'Отваряме албума'))}
            </p>
          </div>
        ) : (
          <div className={readerStyles.entry}>
            <p>
              {album.cover.introduction}
              <br />
              Прожекция: около {runtimeSeconds}&nbsp;секунди
            </p>
            <StoryBrowseButton
              className={`button-primary ${readerStyles.control}`}
              buttonRef={browseButton}
              onOpen={(bounds) => {
                if (status === 'preparing') reset();
                setBrowsing(bounds ?? null);
              }}
            />
            <div className={styles.transport}>
              <Button
                ref={startButton}
                disabled={status === 'preparing'}
                focusableWhenDisabled
                onClick={() => {
                  focusTarget.current = playButton;
                  playback.start();
                }}
              >
                {status === 'preparing'
                  ? 'Зареждаме снимката…'
                  : 'Преживей историята'}
              </Button>
              {soundControl}
            </div>
            {musicHint}
          </div>
        )}
      </div>
      {exit && (
        <StoryAlbumExit
          {...album}
          exit={exit}
          onReveal={close}
          onFinish={() => setExit(undefined)}
        />
      )}
    </main>
  );
}
