import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  type SlotName,
  type StoryRange,
  storyPosition,
  storyRanges,
  storyTimeline,
} from '@/components/invitation/CoupleMotion/storyTimeline';

export function watchStoryScroll(
  scope: HTMLElement,
  element: HTMLElement,
  slot: SlotName,
  onPose: (
    pose: ReturnType<typeof storyTimeline>,
    visible: boolean,
    entranceVisible: boolean,
  ) => void,
) {
  const layout = slot === 'wide' ? 'wide' : 'compact';
  const invitation = scope.querySelector('[data-couple-cue="invitation"]');
  const details = scope.querySelector('[data-couple-cue="details"]');
  const closing = scope.querySelector('[data-couple-cue="closing"]');
  if (!invitation || !details || !closing)
    throw new Error('Missing couple story cues');

  gsap.registerPlugin(ScrollTrigger);
  let ranges: StoryRange[] = [];
  let frame = 0;
  let retired = false;
  const measure = () => {
    const scroll = window.scrollY;
    const viewport = window.innerHeight;
    const { top, height } = element.getBoundingClientRect();
    ranges = storyRanges(slot, {
      viewport,
      maxScroll: ScrollTrigger.maxScroll(window),
      top: top + scroll,
      height,
      invitation: invitation.getBoundingClientRect().top + scroll,
      details: details.getBoundingClientRect().top + scroll,
      closing: closing.getBoundingClientRect().top + scroll,
    });
  };
  const entranceVisibility = 0.35;
  const sample = () => {
    const { top, bottom, height } = element.getBoundingClientRect();
    const visibleHeight =
      Math.min(bottom, window.innerHeight) - Math.max(top, 0);
    const { beat, progress } = storyPosition(ranges, window.scrollY);
    onPose(
      storyTimeline(layout, beat, progress),
      visibleHeight > 0,
      visibleHeight > 0 && visibleHeight >= entranceVisibility * height,
    );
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
  for (const node of [scope, element, invitation, details, closing])
    resize.observe(node);
  const visibility = new IntersectionObserver(sample, {
    threshold: [0, entranceVisibility],
  });
  visibility.observe(element);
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
    visibility.disconnect();
    for (const event of ['hashchange', 'popstate', 'pageshow', 'resize']) {
      window.removeEventListener(event, refresh);
    }
    scope.removeEventListener('toggle', refresh, true);
    document.fonts?.removeEventListener('loadingdone', refresh);
    context.revert();
  };
}
