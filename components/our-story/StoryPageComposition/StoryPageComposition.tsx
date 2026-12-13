'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import styles from './StoryPageComposition.module.css';
import {
  type StoryCompositionScene,
  getCompositionPose,
} from '@/components/our-story/composition';
import type { StoryImageResolver } from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type StoryPageCompositionProps = {
  scene: StoryCompositionScene;
  positionMs: number;
  playback?: StoryPlayback;
  selectedPhotoId?: string;
  inspecting?: boolean;
  showSettledBeat?: boolean;
  supporting?: boolean;
  spreadSide?: 'left' | 'right';
  resolveImage?: StoryImageResolver;
  resolveLocalImage?: StoryImageResolver;
};

function poseProperties(scene: StoryCompositionScene, positionMs: number) {
  const { reveal, outgoing, motion, reframe, caption } = getCompositionPose(
    scene,
    positionMs,
  );
  const reduced = getCompositionPose(scene, positionMs, true);
  return {
    '--frame-reveal': reveal,
    '--frame-outgoing': outgoing,
    '--frame-motion': motion,
    '--frame-reframe': reframe,
    '--frame-caption': caption,
    '--frame-caption-visibility': caption > 0 ? 'visible' : 'hidden',
    '--still-reveal': reduced.reveal,
    '--still-outgoing': reduced.outgoing,
    '--still-caption': reduced.caption,
    '--still-caption-visibility': reduced.caption > 0 ? 'visible' : 'hidden',
  };
}

export function StoryPageComposition({
  scene,
  positionMs,
  playback,
  selectedPhotoId,
  inspecting = false,
  showSettledBeat = false,
  supporting = false,
  spreadSide,
  resolveImage,
  resolveLocalImage,
}: StoryPageCompositionProps) {
  const leaf = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!playback) return;
    const element = leaf.current;
    function applyFrame() {
      const frame = playback?.getFrame();
      if (!frame || frame.interval.id !== scene.interval.id || !element) return;
      for (const [property, value] of Object.entries(
        poseProperties(scene, frame.positionMs),
      )) {
        const text = String(value);
        if (element.style.getPropertyValue(property) !== text)
          element.style.setProperty(property, text);
      }
    }
    applyFrame();
    const unsubscribe = playback.subscribeFrame(applyFrame);
    return () => {
      unsubscribe();
    };
  }, [playback, scene, positionMs]);

  const split = spreadSide && scene.leftPrints !== undefined;
  const left = spreadSide === 'left';
  const framed = scene.prints.some((print) => print.frame);
  const prints = left
    ? scene.prints.slice(0, scene.leftPrints)
    : supporting
      ? scene.prints.slice(0, 1)
      : scene.prints;
  const dateIsHeading =
    scene.date && (!scene.title || scene.layout === 'date-card');
  const dateParts =
    scene.layout === 'date-card' && scene.date?.match(/^(.+?)\s+(\d{4})$/);
  const dateContent = dateParts ? (
    <>
      {dateParts[1]} <span>{dateParts[2]}</span>
    </>
  ) : (
    scene.date
  );
  const date =
    scene.date &&
    (scene.dateTime ? (
      <time
        className={styles.date}
        dateTime={scene.dateTime}
        data-reveal={scene.revealDate || undefined}
      >
        {dateContent}
      </time>
    ) : (
      <span className={styles.date} data-reveal={scene.revealDate || undefined}>
        {dateContent}
      </span>
    ));

  function renderPrint(
    print: StoryCompositionScene['prints'][number],
    outgoing = false,
    onLeft = false,
  ) {
    const { asset, role } = print;
    const selected = !outgoing && asset.id === selectedPhotoId;
    const image =
      (asset.approval === 'approved' ? resolveImage?.(asset.id) : undefined) ??
      resolveLocalImage?.(asset.id);
    const label =
      'placeholderLabel' in asset
        ? asset.placeholderLabel
        : 'Архивният материал не е наличен';
    const transcript = role === 'artifact' && asset.transcript;
    const signatureBreak = transcript ? transcript.lastIndexOf('\n') : -1;
    const printLabel =
      asset.printLabel ??
      (!image && !transcript ? asset.description : undefined);
    const [x, y, width, height] = print.frame ?? [];

    return (
      <figure
        key={asset.id}
        className={styles.print}
        data-asset={asset.id}
        data-role={role}
        data-entrance={print.entrance}
        data-wide-only={!selected ? print.wideOnly : undefined}
        data-omit-on-short={!selected ? print.omitOnShortScreen : undefined}
        data-inspected={selected && inspecting ? true : undefined}
        data-outgoing={outgoing || undefined}
        data-left-print={onLeft || undefined}
        aria-hidden={outgoing || undefined}
        style={
          print.frame
            ? ({
                '--authored-x': `${x}%`,
                '--authored-y': `${y}%`,
                '--authored-width': `${width}cqw`,
                '--authored-height': `${height}cqh`,
                '--image-ratio': image ? image.width / image.height : 1.4,
                '--reframe-origin': print.reframe?.focus
                  .map((value) => `${value}%`)
                  .join(' '),
                '--reframe-delta': print.reframe
                  ? print.reframe.scale - 1
                  : undefined,
              } as CSSProperties)
            : undefined
        }
      >
        <div className={styles.exposure}>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={image.src}
              src={image.src}
              width={image.width}
              height={image.height}
              alt={asset.description}
              decoding={print.frame ? 'sync' : 'async'}
              data-motion={print.motion}
              data-reframe={!!print.reframe || undefined}
              onLoad={
                print.frame
                  ? (event) => {
                      event.currentTarget.dataset.decoded = '';
                    }
                  : undefined
              }
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          )}
          <div className={styles.placeholder}>
            {transcript && !supporting ? (
              <blockquote>
                {signatureBreak < 0 ? (
                  transcript
                ) : (
                  <>
                    <span>{transcript.slice(0, signatureBreak)}</span>
                    {'\n'}
                    <span className={styles.signature}>
                      {transcript.slice(signatureBreak + 1)}
                    </span>
                  </>
                )}
              </blockquote>
            ) : (
              <span>{label}</span>
            )}
          </div>
        </div>
        {!outgoing &&
          (transcript ? (
            <figcaption className={styles.noteCaption}>
              {image && (
                <span className={styles.transcript}>
                  <span className={styles.transcriptLabel}>Набран препис</span>
                  {transcript}
                </span>
              )}
              <span className={styles.noteMissing}>
                Набран препис · оригиналът не е показан
              </span>
            </figcaption>
          ) : (
            printLabel && <figcaption>{printLabel}</figcaption>
          ))}
      </figure>
    );
  }

  return (
    <div className={styles.container}>
      <article
        ref={leaf}
        className={styles.leaf}
        data-composition={
          supporting && scene.layout !== 'artifact' ? 'single' : scene.layout
        }
        data-story-page={scene.interval.pageId}
        data-note-detail={
          (!supporting && scene.desktopSpread === 'note-detail') || undefined
        }
        data-supporting={supporting || undefined}
        data-spread-side={spreadSide}
        data-split={split || undefined}
        data-transition={scene.transition}
        data-framed={framed || undefined}
        data-beat={scene.interval.id}
        data-emphasize-date={scene.emphasizeDate}
        data-settled={showSettledBeat || undefined}
        style={poseProperties(scene, positionMs) as CSSProperties}
      >
        {(!supporting || scene.layout === 'artifact') && !left && (
          <header
            className={styles.heading}
            data-reveal={scene.revealHeading || undefined}
          >
            {(!dateIsHeading || spreadSide) && date}
            {scene.reserveDate && (
              <span className={styles.date} aria-hidden="true" />
            )}
            {!spreadSide && (
              <h2>
                {dateIsHeading ? date : (scene.title ?? scene.chapterTitle)}
              </h2>
            )}
          </header>
        )}
        <div className={styles.prints}>
          {!left &&
            !supporting &&
            scene.outgoing &&
            renderPrint(scene.outgoing, true)}
          {prints.map((print, index) =>
            renderPrint(
              print,
              false,
              !!split && !left && index < (scene.leftPrints ?? 0),
            ),
          )}
        </div>
        {!supporting && scene.caption && (
          <p
            className={styles.caption}
            data-reveal={scene.revealCaption || undefined}
            data-caption-side={scene.captionSide}
            data-caption-window={!!scene.captionWindow || undefined}
          >
            {scene.caption}
          </p>
        )}
      </article>
    </div>
  );
}
