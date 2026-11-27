import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  type StoryProfile,
  type StoryRange,
  storyPosition,
  storyRanges,
  storyTimeline,
} from '@/components/invitation/CoupleMotion/storyTimeline';

export function watchStoryScroll(
  scope: HTMLElement,
  profile: StoryProfile,
  onPose: (
    pose: ReturnType<typeof storyTimeline>,
    entranceVisible: boolean,
    offsetY: number,
  ) => void,
) {
  const invitation = scope.querySelector('[data-couple-cue="invitation"]');
  const compact = profile === 'compact';
  const opening = compact && scope.querySelector('[data-couple-opening]');
  if (!invitation || (compact && !opening))
    throw new Error('Missing couple story cue');
  const masthead =
    compact && document.querySelector('[data-invitation-masthead]');

  gsap.registerPlugin(ScrollTrigger);
  let ranges: StoryRange[] = [];
  let openingTop = 0;
  let openingBottom = 0;
  let mastheadHeight = 0;
  let viewport = 0;
  let frame = 0;
  let retired = false;
  const measure = () => {
    const scroll = window.scrollY;
    viewport = window.innerHeight;
    if (opening) {
      const { top, bottom } = opening.getBoundingClientRect();
      openingTop = top + scroll;
      openingBottom = bottom + scroll;
      mastheadHeight = masthead ? masthead.getBoundingClientRect().height : 0;
    }
    ranges = storyRanges(profile, {
      viewport,
      maxScroll: ScrollTrigger.maxScroll(window),
      openingBottom,
      invitation: invitation.getBoundingClientRect().top + scroll,
    });
  };
  const sample = () => {
    const scroll = window.scrollY;
    const { beat, progress } = storyPosition(ranges, scroll);
    const pose = storyTimeline(profile, beat, progress);
    // Match the camera's width constraint before reserving space for heads.
    const frameHeight = Math.min(
      viewport,
      (window.innerWidth * pose.camera.height) / pose.camera.width,
    );
    const danceOffset = Math.max(
      0,
      Math.min(
        mastheadHeight / 2,
        mastheadHeight + 8 + 0.365 * frameHeight - viewport / 2,
      ),
    );
    let offsetY = danceOffset;
    let entranceVisible = !compact;
    if (opening && (beat === 'welcome' || beat === 'turn')) {
      const height = openingBottom - openingTop;
      const visibleHeight =
        Math.min(openingBottom - scroll, viewport) -
        Math.max(openingTop - scroll, mastheadHeight);
      entranceVisible =
        beat === 'welcome' && height > 0 && visibleHeight >= 0.35 * height;

      // Frame the opening as it scrolls in, then center the camera during the turn.
      const half = Math.min(height, Math.max(0, viewport - mastheadHeight)) / 2;
      const openingCenter =
        openingTop + height / 2 - Math.min(scroll, ranges[0].end);
      const center = Math.max(
        mastheadHeight + half,
        Math.min(openingCenter, viewport - half),
      );
      const blend =
        beat === 'turn' ? progress * progress * (3 - 2 * progress) : 0;
      offsetY += (center - viewport / 2 - danceOffset) * (1 - blend);
    }
    onPose(pose, entranceVisible, offsetY);
  };
  const context = gsap.context(() => {
    measure();
    ScrollTrigger.create({
      trigger: scope,
      start: 0,
      end: 'max',
      onUpdate: sample,
      onRefresh: () => {
        measure();
        sample();
      },
    });
    sample();
  }, scope);

  function refresh() {
    if (retired || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      ScrollTrigger.refresh();
    });
  }

  const resize = new ResizeObserver(refresh);
  for (const node of [scope, invitation]) resize.observe(node);
  if (opening) resize.observe(opening);
  if (masthead) resize.observe(masthead);
  for (const event of ['hashchange', 'popstate', 'pageshow', 'resize']) {
    window.addEventListener(event, refresh);
  }
  scope.addEventListener('toggle', refresh, true);
  void document.fonts?.ready.then(refresh);
  document.fonts?.addEventListener('loadingdone', refresh);

  return () => {
    retired = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    for (const event of ['hashchange', 'popstate', 'pageshow', 'resize']) {
      window.removeEventListener(event, refresh);
    }
    scope.removeEventListener('toggle', refresh, true);
    document.fonts?.removeEventListener('loadingdone', refresh);
    context.revert();
  };
}
