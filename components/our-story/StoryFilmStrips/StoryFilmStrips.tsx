'use client';

import { useLayoutEffect, useRef } from 'react';
import styles from './StoryFilmStrips.module.css';
import {
  type FilmRow,
  filmPosition,
  proposalRows,
} from '@/components/our-story/proposalFilm';
import type { StoryPlayback } from '@/components/our-story/playbackController';
import type { StoryImageResolver } from '@/components/our-story/content';

type StoryFilmStripsProps = {
  rows?: readonly FilmRow[];
  playback: StoryPlayback;
  startMs: number;
  resolveLocalImage: StoryImageResolver;
};

export function StoryFilmStrips({
  rows = proposalRows,
  playback,
  startMs,
  resolveLocalImage,
}: StoryFilmStripsProps) {
  const field = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const tracks = Array.from(field.current!.children) as HTMLElement[];
    let active = true;
    const ready = new Set<HTMLElement>();
    function paint() {
      const frame = playback.getFrame();
      if (!frame) return;
      const ms = frame.positionMs - startMs;
      tracks.forEach((track, index) => {
        if (!ready.has(track)) return;
        const row = rows[index];
        const { frames, opacity } = filmPosition(ms, row);
        const offset = 100 * (1 - frames / row.photos.length);
        track.style.transform = `translate3d(${row.direction === 'right' ? -offset : offset}%,0,0)`;
        track.style.opacity = String(opacity);
      });
    }
    for (const [index, track] of tracks.entries()) {
      const images = Array.from(track.querySelectorAll('img'));
      if (images.length !== rows[index].photos.length) continue;
      // A missing derivative leaves its decorative row dark, never a blank cell.
      Promise.all(images.map((image) => image.decode?.())).then(
        () => {
          if (!active) return;
          ready.add(track);
          paint();
        },
        () => {},
      );
    }
    const unsubscribe = playback.subscribeFrame(paint);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [playback, rows, startMs, resolveLocalImage]);

  return (
    <div ref={field} className={styles.field} aria-hidden="true">
      {rows.map((row) => (
        <div
          key={row.entranceMs}
          className={styles.strip}
          data-direction={row.direction}
        >
          {row.photos.map((id) => {
            const src = resolveLocalImage(id)?.filmSrc;
            return (
              src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={id}
                  src={src}
                  alt=""
                  decoding="async"
                  fetchPriority="low"
                />
              )
            );
          })}
        </div>
      ))}
    </div>
  );
}
