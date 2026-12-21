import { useSyncExternalStore } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { StoryPageComposition } from './index';
import {
  compileStoryCompositions,
  getCompositionPose,
} from '@/components/our-story/composition';
import type { StoryAlbum } from '@/components/our-story/content';
import {
  type PlaybackClock,
  createStoryPlayback,
} from '@/components/our-story/playbackController';
import {
  compileTimeline,
  getTotalDuration,
} from '@/components/our-story/timeline';
import { architectureOpeningFixture } from '@/components/our-story/storyFixtures';
import {
  compositionPreviewFixture,
  resolvePreviewImage,
} from '@/components/our-story/fixtures/compositionFixture';

const timeline = compileTimeline(compositionPreviewFixture);
const scenes = compileStoryCompositions(compositionPreviewFixture, timeline);
const getScene = (id: string) => scenes.get(id)!;
afterEach(cleanup);

it.each(Array.from(scenes.keys()))(
  'restores the same %s DOM after a backward seek as on a direct entry',
  (id) => {
    const scene = getScene(id);
    const positionMs =
      scene.interval.startMs + (scene.revealMs ? scene.revealMs / 2 : 50);
    const target = (
      <StoryPageComposition
        scene={scene}
        positionMs={positionMs}
        resolveImage={resolvePreviewImage}
      />
    );
    const view = render(target);
    const original = view.container.cloneNode(true);
    view.rerender(
      <StoryPageComposition
        scene={getScene('proof-date-last.reply')}
        positionMs={getTotalDuration(timeline)}
        resolveImage={resolvePreviewImage}
      />,
    );
    view.rerender(
      <StoryPageComposition
        scene={getScene('c01-p01-note.read')}
        positionMs={3000}
      />,
    );
    view.rerender(target);
    expect(view.container.isEqualNode(original)).toBe(true);
  },
);

it('keeps established prints and starts only the new scrapbook mounts at partial opacity', () => {
  const scene = getScene('proof-scrapbook.full');
  const position = scene.interval.startMs;
  expect(scene.prints.map(({ entrance }) => entrance)).toEqual([
    'held',
    'held',
    'new',
    'new',
  ]);
  expect(getCompositionPose(scene, position + 250).reveal).toBe(0.5);
  expect(getCompositionPose(scene, position + 500).reveal).toBe(1);
  expect(getCompositionPose(scene, position + 2499).reveal).toBe(1);
  expect(getCompositionPose(scene, position, true)).toMatchObject({
    reveal: 1,
    motion: 1,
  });
  expect(getScene('proof-support.pair').prints[0].entrance).toBe('held');
});

it('retains the previous shot only during a dissolve and exposes no duplicate image to assistive technology', () => {
  const scene = getScene('proof-sequence.second');
  const position = scene.interval.startMs;
  expect(getCompositionPose(scene, position)).toMatchObject({
    reveal: 0,
    outgoing: 1,
  });
  expect(getCompositionPose(scene, position + 350)).toMatchObject({
    reveal: 0.5,
    outgoing: 1,
  });
  expect(getCompositionPose(scene, position + 700)).toMatchObject({
    reveal: 1,
    outgoing: 0,
  });
  expect(getCompositionPose(scene, position + 350, true)).toMatchObject({
    reveal: 1,
    outgoing: 0,
  });
  expect(
    getCompositionPose(
      { ...scene, reducedMotion: 'fade' },
      position + 350,
      true,
    ),
  ).toMatchObject({ reveal: 0.5, outgoing: 1, motion: 1 });
  const { container } = render(
    <StoryPageComposition
      scene={scene}
      positionMs={position + 350}
      resolveImage={resolvePreviewImage}
    />,
  );
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(
    container.querySelector('[data-outgoing]')?.getAttribute('aria-hidden'),
  ).toBe('true');
});

it('keeps captions outside the image and does not anticipate the cake or the reply', () => {
  const portrait = getScene('c01-p04-birthday.portrait');
  const later = getScene('proof-date-last.hold');
  const reply = getScene('proof-date-last.reply');
  const view = render(
    <StoryPageComposition
      scene={portrait}
      positionMs={portrait.interval.endMs}
    />,
  );
  expect(view.container.querySelector('[data-asset="a01-cake"]')).toBeNull();
  const responsiveScenes = compileStoryCompositions(
    architectureOpeningFixture,
    compileTimeline(architectureOpeningFixture),
  );
  expect(
    responsiveScenes.get('c01-p04-birthday.cake')?.prints[0],
  ).toMatchObject({
    wideOnly: true,
    entrance: 'held',
  });
  expect(
    responsiveScenes.get('c01-p04-birthday.pair')?.prints[0],
  ).toMatchObject({
    omitOnShortScreen: true,
    entrance: 'narrow',
  });
  view.rerender(
    <StoryPageComposition scene={later} positionMs={later.interval.startMs} />,
  );
  expect(screen.queryByText(reply.caption!)).toBeNull();
  const date = screen.getByRole('heading').innerHTML;
  view.rerender(
    <StoryPageComposition scene={reply} positionMs={reply.interval.endMs} />,
  );
  expect(screen.getByRole('heading').innerHTML).toBe(date);
  const montage = getScene('proof-montage.last');
  view.rerender(
    <StoryPageComposition
      scene={montage}
      positionMs={montage.interval.startMs}
      resolveImage={resolvePreviewImage}
    />,
  );
  expect(screen.getByText(montage.caption!).closest('figure')).toBeNull();
  expect(montage.revealCaption).toBe(false);
});

it('keeps unavailable assets out of the image loader and preserves the exact note transcription', () => {
  const note = getScene('c01-p01-note.read');
  const source = vi.fn(resolvePreviewImage);
  const view = render(
    <StoryPageComposition
      scene={note}
      positionMs={note.interval.startMs}
      resolveImage={source}
    />,
  );
  expect(source).not.toHaveBeenCalled();
  expect(screen.getByRole('blockquote').textContent).toBe('Здравей\nС.');
  const hero = getScene('proof-hero.push');
  view.rerender(
    <StoryPageComposition
      scene={hero}
      positionMs={hero.interval.startMs}
      resolveImage={source}
    />,
  );
  expect(source).toHaveBeenCalledWith('chart-1');
  const image = screen.getByRole('img') as HTMLImageElement;
  fireEvent.error(image);
  expect(image.hidden).toBe(true);
  expect(screen.getByText('Архивният материал не е наличен')).toBeTruthy();
});

it('reveals an authored date over an already held shot without replaying the photograph', () => {
  const before = getScene('proof-hero.push');
  const after = getScene('proof-hero.date');
  const view = render(
    <StoryPageComposition scene={before} positionMs={before.interval.endMs} />,
  );
  expect(screen.queryByText('Тестова дата')).toBeNull();
  expect(before.reserveDate).toBe(true);
  view.rerender(
    <StoryPageComposition
      scene={after}
      positionMs={after.interval.startMs + 250}
    />,
  );
  expect(screen.getByText('Тестова дата').dataset.reveal).toBe('true');
  expect(after.prints[0].entrance).toBe('held');
  expect(
    getCompositionPose(after, after.interval.startMs + 250, true).reveal,
  ).toBe(0.5);
});

it('permits an aligned cut only for different, approved prints in the same reviewed framing group', () => {
  const scene = getScene('proof-montage.match');
  expect(scene.transition).toBe('match-cut');
  expect(scene.outgoing).toBeUndefined();
  expect(getCompositionPose(scene, scene.interval.startMs).reveal).toBe(1);
  const invalid: StoryAlbum = {
    ...compositionPreviewFixture,
    assets: compositionPreviewFixture.assets.map((asset) =>
      asset.id === 'chart-2' && asset.kind === 'photo'
        ? { ...asset, approval: 'placeholder', placeholderLabel: 'Тест' }
        : asset,
    ),
  };
  expect(() => compileTimeline(invalid)).toThrow(
    /explicitly reviewed matching frame/,
  );
});

it('samples the controller without a React render per frame and restores its played pose after seeks', () => {
  let now = 0;
  let pending: (() => void) | undefined;
  const clock: PlaybackClock = {
    now: () => now,
    requestFrame(callback) {
      pending = callback;
      return () => {
        pending = undefined;
      };
    },
  };
  const playback = createStoryPlayback(timeline, { clock });
  onTestFinished(() => playback.exit());
  const resolveImage = vi.fn(resolvePreviewImage);
  function Host() {
    const { interval } = useSyncExternalStore(
      playback.subscribe,
      playback.getSnapshot,
    );
    const scene = interval && scenes.get(interval.id);
    return (
      scene && (
        <StoryPageComposition
          scene={scene}
          positionMs={scene.interval.startMs}
          playback={playback}
          resolveImage={resolveImage}
        />
      )
    );
  }
  const scene = getScene('proof-sequence.second');
  const view = render(<Host />);
  act(() => {
    playback.start();
    playback.seek(scene.interval.startMs);
  });
  resolveImage.mockClear();
  act(() => {
    now = 350;
    pending?.();
  });
  expect(resolveImage).not.toHaveBeenCalled();
  const played = view.container.innerHTML;
  const direct = render(
    <StoryPageComposition
      scene={scene}
      positionMs={scene.interval.startMs + 350}
      resolveImage={resolvePreviewImage}
    />,
  );
  expect(played).toBe(direct.container.innerHTML);
  act(() => playback.pause());
  expect(pending).toBeUndefined();
  expect(view.container.innerHTML).toBe(played);
  act(() => playback.seek(getTotalDuration(timeline)));
  act(() => playback.seek(scene.interval.startMs + 350));
  expect(view.container.innerHTML).toBe(played);
  act(() => playback.seek(scene.interval.startMs + 700));
  act(() => playback.seek(scene.interval.startMs + 350));
  expect(view.container.innerHTML).toBe(played);
});
