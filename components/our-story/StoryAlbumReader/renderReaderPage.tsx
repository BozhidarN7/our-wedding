import type { Drag } from './usePageDrag';
import { MemoryPage } from './MemoryPage';
import { spreadsByPage } from './memorySpreads';
import { AlbumPhotoGroups } from './albumControls';
import { getReadingSpreads, renderAlbumPage } from './renderAlbumPage';
import type { StoryAlbum } from '@/components/our-story/content';

export function getReaderPages(album: StoryAlbum, firstChapterNumber: number) {
  return album.chapters.flatMap((chapter, chapterIndex) =>
    chapter.pages.flatMap((page) => {
      const configured =
        page.desktopSpread === 'chapter'
          ? spreadsByPage.get(page.id)
          : undefined;
      const layouts = configured?.filter(
        (layout) => !layout.endpaper || album.endpaperTurn,
      ) ?? [undefined];
      return layouts.map((memory, index) => ({
        spreadPosition: memory
          ? { number: index + 1, total: layouts.length }
          : undefined,
        memory,
        page,
        chapterTitle: chapter.title,
        chapterId: chapter.id,
        chapterNumber: firstChapterNumber + chapterIndex,
      }));
    }),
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

function renderReaderPage({
  entry,
  group,
  turning,
  interactive,
  onSelect,
  ...options
}: ReaderPageOptions) {
  const { page, chapterTitle } = entry;
  if (entry.memory)
    return (
      <MemoryPage
        spread={entry.memory}
        right={options.view === 'chapter-right'}
        title={chapterTitle}
        assets={options.assets}
        resolve={options.resolveLocalImage}
        interactive={interactive && !turning}
        titleId={options.titleId}
        positionId={options.positionId}
      />
    );
  const chapterPage = page.desktopSpread === 'chapter';
  const index = group ?? (chapterPage ? 0 : page.beats.length - 1);
  const { view } = options;
  const supportsGroups = chapterPage || (!view && !page.desktopSpread);
  return renderAlbumPage({
    ...entry,
    ...options,
    beatIndex: supportsGroups ? index : undefined,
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

export function createPageRenderer(
  pages: ReturnType<typeof getReaderPages>,
  assets: StoryAlbum['assets'],
  firstPageTitleId: string,
  positionId: string,
  resolveLocalImage: ReaderPageOptions['resolveLocalImage'],
  photoGroups: Record<string, number>,
  turning: boolean,
  select: (id: string, index: number) => void,
) {
  return function renderPage(
    pageIndex: number,
    focus = false,
    view?: Parameters<typeof renderReaderPage>[0]['view'],
    interactive = focus,
  ) {
    const entry = pages[pageIndex];
    return renderReaderPage({
      entry,
      assets,
      titleId: focus ? firstPageTitleId : undefined,
      positionId: focus ? positionId : undefined,
      resolveLocalImage,
      view,
      group: photoGroups[entry.page.id],
      interactive,
      turning,
      onSelect: (index) => select(entry.page.id, index),
    });
  };
}

export type Reading = {
  index: number;
  step: -1 | 1 | null;
  drag?: Drag;
  opening?: DOMRectReadOnly;
};

export function getReaderPosition(
  pages: ReturnType<typeof getReaderPages>,
  wide: boolean,
  reading: Reading | null,
) {
  const spreads = getReadingSpreads(
    pages.map(({ page }) => page),
    wide,
  );
  const spread = spreads.findLastIndex(
    ({ start }) => start <= (reading?.index ?? -1),
  );
  const index = spreads[spread]?.start ?? null;
  const nextSpread = reading?.step ? spreads[spread + reading.step] : undefined;
  return { spreads, spread, index, nextSpread };
}
