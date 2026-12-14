import type { StoryTimeline } from '@/components/our-story/timeline';
import { proposalMemories } from '@/components/our-story/proposalChapter';
import { reunionFilmShots } from '@/components/our-story/reunionFilm';
import type { StoryTravelStageProps } from '@/components/our-story/StoryTravelStage';
import type { StoryAdventuresStageProps } from '@/components/our-story/StoryAdventuresStage';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type OpeningPictureOptions = {
  album: StoryAlbum;
  prepared?: (src: string) => Promise<boolean> | undefined;
  playback: StoryPlayback;
  snapshot: ReturnType<StoryPlayback['getSnapshot']>;
  timeline: StoryTimeline;
  scene?: StoryCompositionScene;
  stillScene?: StoryCompositionScene;
  scenes: ReadonlyMap<string, StoryCompositionScene>;
  reducedMotion: boolean;
  adventuresStartMs?: number;
  resolveLocalImage?: StoryImageResolver;
};

export function getOpeningPicture({
  album,
  prepared,
  playback,
  snapshot,
  timeline,
  scene,
  stillScene,
  scenes,
  reducedMotion,
  adventuresStartMs,
  resolveLocalImage,
}: OpeningPictureOptions) {
  const { interval, status, inspection } = snapshot;
  const adventures =
    adventuresStartMs !== undefined && interval?.chapterId === 'c03';
  const home =
    scene &&
    (scene.interval.chapterId === 'c05' ||
      scene.interval.id === 'c04.venice' ||
      proposalMemories.get(scene.interval.id)?.phase === 'portal');
  const travel =
    scene &&
    !home &&
    (scene.interval.chapterId === 'c04' ||
      scene.interval.id === 'c03.winter.more-snowmen');
  const common = {
    assets: album.assets,
    playback,
    reducedMotion,
    resolveLocalImage,
    inspecting: status === 'inspecting',
  };
  const opticalStage =
    scene && adventures && !travel
      ? ({
          ...common,
          scene,
          startMs: adventuresStartMs,
        } satisfies StoryAdventuresStageProps)
      : undefined;
  const flatPaper =
    typeof CSS !== 'undefined' &&
    !!CSS.supports &&
    !CSS.supports('transform-style', 'preserve-3d');
  const homeStage =
    scene && home
      ? {
          ...common,
          prepared,
          landing:
            interval?.kind === 'page-turn'
              ? [...scenes.values()].find(
                  (item) => item.interval.startMs === interval.endMs,
                )
              : undefined,
          reducedMotion: reducedMotion || flatPaper,
          scene,
          selected: common.inspecting ? inspection?.assetId : undefined,
          turn: interval?.kind === 'page-turn' ? interval.id : undefined,
        }
      : undefined;
  const travelStage =
    scene && travel
      ? ({
          ...common,
          scene,
          selected: common.inspecting ? inspection?.assetId : undefined,
          turn: interval?.id === 'c03.turn' ? interval.id : undefined,
        } satisfies StoryTravelStageProps)
      : undefined;
  const bookScene = stillScene ?? scene;
  const chapterPages = album.chapters[0]?.pages[0]?.desktopSpread === 'chapter';
  const heldEdit =
    interval?.kind === 'page-turn' &&
    (adventures || interval.toPageId === 'c03');
  const selectedPhoto =
    inspection && album.assets.find(({ id }) => id === inspection.assetId);
  const chapterId = interval?.chapterId;
  const pictureStart = timeline.pages.find(
    (page) => page.chapterId === chapterId,
  )?.startMs;
  const hasStageLight =
    opticalStage ||
    travelStage ||
    homeStage ||
    (scene?.interval.chapterId === 'c01' &&
      scene.desktopSpread === 'chapter') ||
    (bookScene && reunionFilmShots.has(bookScene.interval.id));
  const atmosphere =
    chapterId &&
    interval.kind !== 'opening' &&
    pictureStart !== undefined &&
    hasStageLight
      ? {
          chapterId,
          startMs: pictureStart,
          playback,
          reducedMotion: homeStage?.reducedMotion ?? reducedMotion,
        }
      : undefined;

  return {
    atmosphere,
    chapterPages,
    opticalStage,
    travelStage,
    homeStage,
    book: {
      album,
      playback,
      snapshot,
      scene: bookScene,
      chapterPictureStartMs: pictureStart,
      facingScene: getFacingScene(scenes, scene, chapterPages),
      reducedMotion,
      resolveLocalImage,
    },
    pausedMessage:
      status !== 'paused'
        ? undefined
        : opticalStage || travelStage || homeStage || heldEdit
          ? 'Прожекцията е на пауза'
          : !chapterPages && interval?.kind === 'page-turn'
            ? 'Обръщането е на пауза'
            : undefined,
    photoDescription:
      selectedPhoto && selectedPhoto.kind !== 'audio'
        ? selectedPhoto.description
        : undefined,
  };
}

function getFacingScene(
  scenes: ReadonlyMap<string, StoryCompositionScene>,
  scene: StoryCompositionScene | undefined,
  chapterPages: boolean,
) {
  if (!scene || scene.desktopSpread === 'note-detail') return scene;
  const { chapterId, pageId, startMs } = scene.interval;
  return (
    [...scenes.values()].findLast(
      ({ interval, prints }) =>
        prints.length > 0 &&
        interval.endMs <= startMs &&
        (chapterPages
          ? interval.chapterId === chapterId
          : interval.pageId !== pageId || scene.desktopSpread === 'photo-pair'),
    ) ?? scene
  );
}
