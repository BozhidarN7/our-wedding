import { adventuresOutgoingTurn } from '@/components/our-story/adventuresChapter';
import {
  firstAdventure,
  lastAdventure,
} from '@/components/our-story/adventuresFilm';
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

const paperTurns = [
  ['c01.holidays.new-year', 'a03-new-year', 'c02.april.snow', 'a02-snow'],
  [
    'c02.devin.platform',
    'a02-devin-platform',
    firstAdventure.id,
    firstAdventure.assetId,
  ],
  [lastAdventure.id, lastAdventure.assetId, 'c04.window', 'a04-window'],
] as const;

export function getOpeningPicture({
  album,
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
  const chapterPages = album.chapters[0]?.pages[0]?.desktopSpread === 'chapter';
  const adventures =
    adventuresStartMs !== undefined && interval?.chapterId === 'c03';
  const home =
    scene &&
    (scene.interval.chapterId === 'c05' ||
      scene.interval.id === 'c04.alpine-heart' ||
      proposalMemories.get(scene.interval.id)?.phase === 'portal');
  const travel = scene && !home && scene.interval.chapterId === 'c04';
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
  const handoff =
    chapterPages && scene
      ? findPaperHandoff(scene, scenes, timeline)
      : undefined;
  const paperStage =
    scene && handoff && !common.inspecting && !reducedMotion && !flatPaper
      ? {
          ...common,
          scene,
          landing: handoff.arriving ? undefined : handoff.incoming,
          turn: interval?.kind === 'page-turn' ? handoff.turnId : undefined,
          handoff,
        }
      : undefined;
  const homeStage =
    scene && home
      ? {
          ...common,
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
          turn:
            !handoff && interval?.id === 'c03.turn' ? interval.id : undefined,
        } satisfies StoryTravelStageProps)
      : undefined;
  const bookScene = stillScene ?? scene;
  const firstScene =
    interval?.kind === 'opening' && chapterPages && !reducedMotion && !flatPaper
      ? [...scenes.values()].find(
          (item) => item.interval.startMs === interval.endMs,
        )
      : undefined;
  const entrance =
    firstScene?.interval.chapterId === 'c01' && firstScene.prints[0]
      ? firstScene
      : undefined;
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
    entrance ||
    (scene?.interval.chapterId === 'c01' &&
      scene.desktopSpread === 'chapter') ||
    (bookScene && reunionFilmShots.has(bookScene.interval.id));
  const atmosphere =
    chapterId &&
    (interval.kind !== 'opening' || entrance) &&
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
    paperStage,
    book: {
      album,
      playback,
      snapshot,
      scene: entrance ?? bookScene,
      previewOpening: !!entrance,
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

function findPaperHandoff(
  scene: StoryCompositionScene,
  scenes: ReadonlyMap<string, StoryCompositionScene>,
  timeline: StoryTimeline,
) {
  if (scene.interval.id === 'c04.window' && scene.interval.startMs === 0)
    return {
      incoming: scene,
      incomingAsset: 'a04-window',
      outgoingAsset: 'a04-window',
      turnStart: 0,
      turnEnd: 0,
      turnId: 'c04.entry',
      arriving: true,
    };
  if (scene.interval.id === firstAdventure.id && scene.interval.startMs === 0)
    return {
      incoming: scene,
      incomingAsset: firstAdventure.assetId,
      outgoingAsset: firstAdventure.assetId,
      turnStart: 0,
      turnEnd: 0,
      turnId: 'c03.entry',
      arriving: true,
    };
  if (scene.interval.id === lastAdventure.id && !scenes.has('c04.window')) {
    const end = scene.interval.endMs;
    return {
      incoming: scene,
      incomingAsset: lastAdventure.assetId,
      outgoingAsset: lastAdventure.assetId,
      turnId: 'c03.exit',
      turnStart: end,
      turnEnd: end + adventuresOutgoingTurn.durationMs,
      arriving: false,
    };
  }
  for (const [
    outgoingId,
    outgoingAsset,
    incomingId,
    incomingAsset,
  ] of paperTurns) {
    const outgoing = scenes.get(outgoingId);
    const incoming = scenes.get(incomingId);
    if (!outgoing || !incoming || (scene !== outgoing && scene !== incoming))
      continue;
    const turn = timeline.intervals.find(
      (step) =>
        step.kind === 'page-turn' &&
        step.startMs === outgoing.interval.endMs &&
        step.endMs === incoming.interval.startMs &&
        step.toPageId === incoming.interval.pageId,
    );
    if (turn)
      return {
        incoming,
        incomingAsset,
        outgoingAsset,
        turnStart: turn.startMs,
        turnEnd: turn.endMs,
        turnId: turn.id,
        arriving: scene === incoming,
      };
  }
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
