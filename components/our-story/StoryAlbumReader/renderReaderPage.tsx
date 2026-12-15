import { AlbumPhotoGroups } from './albumControls';
import { renderAlbumPage } from './renderAlbumPage';
import type { StoryAlbum } from '@/components/our-story/content';

export function getReaderPages(album: StoryAlbum, firstChapterNumber: number) {
  return album.chapters.flatMap((chapter, chapterIndex) =>
    chapter.pages.map((page) => ({
      page: page.manualBeats ? { ...page, beats: page.manualBeats } : page,
      chapterTitle: chapter.title,
      chapterId: chapter.id,
      chapterNumber: firstChapterNumber + chapterIndex,
    })),
  );
}

type ReaderPageOptions = Pick<
  Parameters<typeof renderAlbumPage>[0],
  'resolveLocalImage' | 'view' | 'titleId' | 'positionId' | 'assets'
> & {
  entry: ReturnType<typeof getReaderPages>[number];
  group?: number;
  turning: boolean;
  interactive: boolean;
  onSelect: (index: number) => void;
};

export function renderReaderPage({
  entry,
  group,
  turning,
  interactive,
  onSelect,
  ...options
}: ReaderPageOptions) {
  const { page, chapterTitle } = entry;
  const chapterPage = page.desktopSpread === 'chapter';
  const index = group ?? (chapterPage ? 0 : page.beats.length - 1);
  const { view } = options;
  const supportsGroups = chapterPage || (!view && !page.desktopSpread);
  return renderAlbumPage({
    ...entry,
    ...options,
    beatIndex: supportsGroups ? index : undefined,
    inspectPhotos: interactive && !turning && !!page.manualBeats,
    groupControls: interactive &&
      view !== 'chapter-right' &&
      supportsGroups &&
      page.beats.length > 1 && (
        <AlbumPhotoGroups
          title={page.title ?? chapterTitle}
          index={index}
          count={page.beats.length}
          turning={turning}
          select={onSelect}
        />
      ),
  });
}
