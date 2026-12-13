'use client';

import { Button } from '@ui-sdk/react/button';
import { useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import styles from './StoryPhotoInspection.module.css';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type StoryPhotoInspectionProps = {
  playback: StoryPlayback;
  description?: string;
  revealControlsOnOpen?: boolean;
  reserveTriggerSpace?: boolean;
};

export function StoryPhotoInspection({
  playback,
  description,
  revealControlsOnOpen,
  reserveTriggerSpace,
}: StoryPhotoInspectionProps) {
  const { status, inspection, interval } = useSyncExternalStore(
    playback.subscribe,
    playback.getSnapshot,
    playback.getSnapshot,
  );
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const open = status === 'inspecting';
  useLayoutEffect(() => {
    if (open && revealControlsOnOpen) {
      steps.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open, inspection?.assetId, revealControlsOnOpen]);

  const navigation = playback.getPhotoInspection();
  if (
    (!navigation && !reserveTriggerSpace) ||
    (interval?.kind === 'page-turn' && interval.toPageId === null)
  )
    return null;

  const { index, photos } = navigation ?? { index: 0, photos: [] };

  function close() {
    trigger.current?.focus({ preventScroll: true });
    playback.closeInspection();
  }

  return (
    <section
      className={styles.inspection}
      aria-label="Преглед на снимките"
      aria-hidden={!navigation || undefined}
      data-story-inspection-reserved={!navigation || undefined}
      onKeyDown={(event) => {
        if (
          !open ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }
        if (event.key === 'ArrowLeft') playback.previousPhoto();
        else if (event.key === 'ArrowRight') playback.nextPhoto();
        else if (event.key === 'Escape') close();
        else return;
        event.preventDefault();
      }}
    >
      <Button
        ref={trigger}
        className={styles.trigger}
        disabled={!navigation}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open) close();
          else {
            trigger.current?.focus({ preventScroll: true });
            playback.openInspection();
          }
        }}
      >
        {open ? 'Затвори прегледа' : 'Разгледай снимките'}
      </Button>
      <div id={panelId} hidden={!open}>
        <p className={styles.selection} role="status">
          {open && (
            <>
              <strong>
                Снимка {index + 1} от {photos.length}
              </strong>
              {description && <span>{description}</span>}
            </>
          )}
        </p>
        <div ref={steps} className={styles.steps}>
          <Button
            disabled={index === 0}
            focusableWhenDisabled
            onClick={playback.previousPhoto}
          >
            Предишна снимка
          </Button>
          <Button
            disabled={index === photos.length - 1}
            focusableWhenDisabled
            onClick={playback.nextPhoto}
          >
            Следваща снимка
          </Button>
        </div>
      </div>
    </section>
  );
}
