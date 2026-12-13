import { travelWindowBeatId } from '@/components/our-story/adventuresFilm';
import type { StoryAdventuresStageProps } from '@/components/our-story/StoryAdventuresStage';
import type { StoryCompositionScene } from '@/components/our-story/composition';
import type {
  StoryAlbum,
  StoryImageResolver,
} from '@/components/our-story/content';
import type { StoryPlayback } from '@/components/our-story/playbackController';

type OpeningPictureOptions = {
  album: StoryAlbum;
  playback: StoryPlayback;
  snapshot: ReturnType<StoryPlayback['getSnapshot']>;
  scene?: StoryCompositionScene;
  stillScene?: StoryCompositionScene;
  scenes: ReadonlyMap<string, StoryCompositionScene>;
  reducedMotion: boolean;
  adventuresStartMs?: number;
  resolveLocalImage?: StoryImageResolver;
};

export function getOpeningPicture({
  album,
  playback,
  snapshot,
  scene,
  stillScene,
  scenes,
  reducedMotion,
  adventuresStartMs,
  resolveLocalImage,
}: OpeningPictureOptions) {
  const { interval, status, inspection } = snapshot;
  const bridge = interval?.id === travelWindowBeatId;
  const adventures =
    adventuresStartMs !== undefined && interval?.chapterId === 'c03';
  const opticalStage =
    scene && (bridge || adventures)
      ? ({
          scene,
          assets: album.assets,
          playback,
          startMs: bridge ? scene.interval.startMs : (adventuresStartMs ?? 0),
          bridge,
          reducedMotion,
          inspecting: status === 'inspecting',
          resolveLocalImage,
        } satisfies StoryAdventuresStageProps)
      : undefined;
  const bookScene =
    scene?.interval.id === 'c04.paris' &&
    scene.outgoing?.assetId === 'a04-window'
      ? { ...scene, transition: 'cut' as const, outgoing: undefined }
      : (stillScene ?? scene);
  const chapterPages = album.chapters[0]?.pages[0]?.desktopSpread === 'chapter';
  const heldEdit =
    interval?.kind === 'page-turn' &&
    (adventures || interval.toPageId === 'c03');
  const selectedPhoto =
    inspection && album.assets.find(({ id }) => id === inspection.assetId);
  return {
    chapterPages,
    opticalStage,
    book: {
      album,
      playback,
      snapshot,
      scene: bookScene,
      facingScene: getFacingScene(scenes, scene, chapterPages),
      reducedMotion,
      resolveLocalImage,
    },
    pausedMessage:
      status !== 'paused'
        ? undefined
        : opticalStage || heldEdit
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
