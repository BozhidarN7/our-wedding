import { useRef } from 'react';
export function usePrintLift() {
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const origin = useRef<HTMLElement | null>(null);
  function lift(button: HTMLElement) {
    const panel = dialog.current!;
    const print = panel.querySelector<HTMLElement>('figure')!;
    print.replaceChildren(
      ...Array.from(button.children, (node) => node.cloneNode(true)),
    );
    print.className = button.className;
    print.style.aspectRatio = button.style.aspectRatio;
    print.style.setProperty(
      '--ratio',
      button.style.getPropertyValue('--ratio'),
    );
    origin.current = button;
    panel.showModal();
    button.style.visibility = 'hidden';
    animate(false);
  }
  function animate(returning: boolean) {
    if (closing.current) return;
    closing.current = returning;
    const panel = dialog.current!;
    const button = origin.current!;
    const print = panel.querySelector('figure')!;
    const from = button.getBoundingClientRect();
    for (const element of [panel, print]) {
      for (const animation of element.getAnimations()) animation.cancel();
    }
    const to = print.getBoundingClientRect();
    const transform = `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) rotate(${getComputedStyle(button).getPropertyValue('--angle')}) scale(${button.offsetWidth / to.width})`;
    const duration = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      .matches
      ? 0
      : 430;
    const options = {
      duration,
      easing: 'cubic-bezier(.22,.7,.25,1)',
      direction: returning ? ('reverse' as const) : ('normal' as const),
    };
    panel.animate(
      [
        { backgroundColor: 'transparent' },
        { backgroundColor: 'rgb(29 12 16 / 68%)' },
      ],
      options,
    );
    const motion = print.animate(
      [
        { transform, boxShadow: '0 2px 6px #36231544' },
        { transform: 'none', boxShadow: '0 24px 60px #160a0c88' },
      ],
      options,
    );
    if (returning)
      motion.onfinish = () => {
        button.style.visibility = '';
        panel.close();
        print.replaceChildren();
        button.focus({ preventScroll: true });
        closing.current = false;
        origin.current = null;
      };
  }
  return { dialog, lift, animate };
}
