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
  const invitation = scope.querySelector('[data-couple-cue="invitation"]');
  if (!invitation) throw new Error('Missing couple story cue');
  const masthead =
    slot === 'hero' && document.querySelector('[data-invitation-masthead]');

  gsap.registerPlugin(ScrollTrigger);
  let ranges: StoryRange[] = [];
  let dockTop = 0;
  let dockHeight = 0;
  let docked = false;
  let portraitHeight = 0;
  let frame = 0;
  let retired = false;
  const measure = () => {
    const scroll = window.scrollY;
    const viewport = window.innerHeight;
    const { top, height } = element.getBoundingClientRect();
    if (slot === 'hero') {
      dockTop = masthead ? masthead.getBoundingClientRect().height : 0;
      dockHeight = parseFloat(getComputedStyle(element).scrollMarginBlockEnd);
      element.style.setProperty('--couple-dock-top', `${dockTop}px`);
    }
    ranges = storyRanges(slot, {
      viewport,
      maxScroll: ScrollTrigger.maxScroll(window),
      top: top + scroll,
      height,
      invitation: invitation.getBoundingClientRect().top + scroll,
    });
  };
  const entranceVisibility = 0.35;
  const sample = () => {
    const { top, bottom, height } = element.getBoundingClientRect();
    if (slot === 'hero') {
      const nextDocked = top <= dockTop;
      if (nextDocked !== docked) {
        docked = nextDocked;
        element.toggleAttribute('data-couple-docked', docked);
      }
      if (docked) {
        const nextHeight = Math.min(
          height,
          Math.max(dockHeight, Math.round(bottom - dockTop)),
        );
        if (nextHeight !== portraitHeight) {
          portraitHeight = nextHeight;
          element.style.setProperty(
            '--couple-portrait-visible',
            `${nextHeight}px`,
          );
        }
      }
    }
    const visibleHeight =
      Math.min(bottom, window.innerHeight) - Math.max(top, 0);
    const { beat, progress } = storyPosition(ranges, window.scrollY);
    onPose(
      storyTimeline(slot, beat, progress),
      docked || visibleHeight > 0,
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
  for (const node of [scope, element, invitation]) resize.observe(node);
  if (masthead) resize.observe(masthead);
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
    element.removeAttribute('data-couple-docked');
    element.style.removeProperty('--couple-dock-top');
    element.style.removeProperty('--couple-portrait-visible');
    for (const event of ['hashchange', 'popstate', 'pageshow', 'resize']) {
      window.removeEventListener(event, refresh);
    }
    scope.removeEventListener('toggle', refresh, true);
    document.fonts?.removeEventListener('loadingdone', refresh);
    context.revert();
  };
}
