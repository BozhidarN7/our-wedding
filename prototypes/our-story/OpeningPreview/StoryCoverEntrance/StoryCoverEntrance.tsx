import type { ComponentProps } from 'react';
import styles from './StoryCoverEntrance.module.css';
import { mountedNote } from '@/components/our-story/StoryMemoriesStage';
import { StoryPageComposition } from '@/components/our-story/StoryPageComposition';
import { StoryCinematicBook } from '@/components/our-story/StoryCinematicBook';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';

type CinematicBookProps = ComponentProps<typeof StoryCinematicBook>;
type StoryCoverEntranceProps = {
  book: Pick<
    CinematicBookProps,
    | 'album'
    | 'playback'
    | 'snapshot'
    | 'resolveLocalImage'
    | 'previewOpening'
    | 'scene'
  >;
  previewLabel: string;
};

export function StoryCoverEntrance({
  book: { album, playback, snapshot, resolveLocalImage, previewOpening, scene },
  previewLabel,
}: StoryCoverEntranceProps) {
  if (!previewOpening || !scene) return null;

  const first = scene.prints[0];
  const note =
    first.assetId === 'a01-note' && resolveLocalImage?.(first.assetId);
  const openingPrint = note ? (
    mountedNote(note.src)
  ) : (
    <StoryPageComposition
      scene={{ ...scene, prints: [{ ...first, frame: undefined }] }}
      positionMs={scene.interval.startMs}
      supporting
      resolveLocalImage={resolveLocalImage}
    />
  );
  return (
    <div
      className={`${readerStyles.deskSurface} ${styles.layer}`}
      data-story-entrance-layer=""
      aria-hidden="true"
    >
      <header className={readerStyles.masthead}>
        <p>{album.cover?.names}</p>
        <p>{previewLabel}</p>
      </header>
      <div className={`${readerStyles.desk} ${styles.desk}`}>
        <StoryCinematicBook
          album={album}
          playback={playback}
          snapshot={snapshot}
          resolveLocalImage={resolveLocalImage}
          openingPrint={openingPrint}
        />
      </div>
    </div>
  );
}
