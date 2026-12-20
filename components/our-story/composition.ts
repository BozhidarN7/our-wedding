import type { StoryAlbum, StoryAsset, StoryPrint } from './content';
import type { StoryTimeline } from './timeline';

type ImageAsset = Exclude<StoryAsset, { kind: 'audio' }>;

type CompositionPrint = StoryPrint & {
  readonly asset: ImageAsset;
  readonly entrance: 'new' | 'narrow' | 'held';
};

export type StoryCompositionScene =
  ReturnType<typeof compileStoryCompositions> extends ReadonlyMap<
    string,
    infer Scene
  >
    ? Scene
    : never;

export function compileStoryCompositions(
  album: StoryAlbum,
  timeline: StoryTimeline,
) {
  const assets = new Map(album.assets.map((asset) => [asset.id, asset]));
  const ranges = new Map(
    timeline.intervals.map((interval) => [interval.id, interval]),
  );
  const entries = album.chapters.flatMap((chapter) =>
    chapter.pages.flatMap((page) => {
      const dateFor = (beat: (typeof page.beats)[number]) =>
        beat.date === undefined ? page.date : beat.date;
      const captionFor = (beat: (typeof page.beats)[number]) =>
        beat.caption === undefined ? page.caption : beat.caption;

      return page.beats.map((beat, index) => {
        const interval = ranges.get(beat.id);
        if (interval?.kind !== 'beat' || interval.pageId !== page.id) {
          throw new Error(`Missing compiled composition interval: ${beat.id}`);
        }
        const previous = page.beats[index - 1];
        function toPrint(
          print: StoryPrint,
          entrance: CompositionPrint['entrance'],
        ): CompositionPrint {
          const asset = assets.get(print.assetId);
          if (
            !asset ||
            asset.kind === 'audio' ||
            asset.approval === 'rejected'
          ) {
            throw new Error(`Missing composition image: ${print.assetId}`);
          }
          return { ...print, asset, entrance };
        }

        const previousPrint = previous?.composition.prints?.[0];
        return [
          beat.id,
          {
            interval,
            layout: beat.composition.layout,
            transition: beat.transition ?? 'reveal',
            revealMs: beat.revealMs ?? 0,
            reducedMotion: beat.reducedMotion,
            reducedMotionAnchor: beat.reducedMotionAnchor,
            title: page.title,
            desktopSpread: page.desktopSpread,
            leftPrints: beat.leftPrints,
            chapterTitle: chapter.title,
            date: dateFor(beat),
            dateTime:
              beat.dateTime ??
              (beat.date === undefined ? page.dateTime : undefined),
            reserveDate: !!page.title && !!page.date && beat.date === null,
            emphasizeDate: beat.emphasizeDate ?? page.emphasizeDate,
            caption: captionFor(beat),
            captionSide: beat.captionSide,
            captionWindow: beat.captionWindow,
            revealHeading: !previous,
            revealDate: !!previous && dateFor(beat) !== dateFor(previous),
            revealCaption:
              !previous || captionFor(beat) !== captionFor(previous),
            prints:
              beat.composition.prints?.map((print) => {
                const held = previous?.composition.prints?.find(
                  ({ assetId }) => assetId === print.assetId,
                );
                return toPrint(
                  print,
                  !held || beat.transition === 'dissolve'
                    ? 'new'
                    : held.wideOnly && !print.wideOnly
                      ? 'narrow'
                      : 'held',
                );
              }) ?? [],
            outgoing:
              beat.transition === 'dissolve' && previousPrint
                ? toPrint(previousPrint, 'held')
                : undefined,
          },
        ] as const;
      });
    }),
  );
  return new Map(entries);
}

export function getCompositionPose(
  scene: StoryCompositionScene,
  positionMs: number,
  reducedMotion = false,
) {
  const { startMs, endMs } = scene.interval;
  const elapsedMs = Math.min(
    endMs - startMs,
    Math.max(0, positionMs - startMs || 0),
  );
  const fades =
    scene.transition !== 'cut' &&
    scene.transition !== 'match-cut' &&
    (!reducedMotion || scene.reducedMotion === 'fade');
  const progress =
    fades && scene.revealMs ? Math.min(1, elapsedMs / scene.revealMs) : 1;
  const reveal = progress * progress * (3 - 2 * progress);
  const window = scene.captionWindow;
  const caption = !window
    ? 1
    : elapsedMs < window.fromMs || elapsedMs >= window.toMs
      ? 0
      : reducedMotion
        ? 1
        : Math.min(
            1,
            window.fadeInMs ? (elapsedMs - window.fromMs) / window.fadeInMs : 1,
            window.fadeOutMs ? (window.toMs - elapsedMs) / window.fadeOutMs : 1,
          );
  const reframe = scene.prints.find((print) => print.reframe)?.reframe;
  const travel =
    reframe && !reducedMotion
      ? Math.min(
          1,
          Math.max(
            0,
            (elapsedMs - reframe.fromMs) / (reframe.toMs - reframe.fromMs),
          ),
        )
      : 0;
  return {
    reveal,
    outgoing: scene.outgoing && reveal < 1 ? 1 : 0,
    motion: reducedMotion ? 1 : elapsedMs / (endMs - startMs),
    caption,
    reframe: travel * travel * (3 - 2 * travel),
  };
}
