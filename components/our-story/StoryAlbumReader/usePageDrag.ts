import { type PointerEvent, useRef } from 'react';

export class Drag {
  progress = 0;
  released?: boolean;
  private listener?: () => void;
  subscribe(listener: () => void) {
    this.listener = listener;
    listener();
    return () => {
      this.listener = undefined;
    };
  }
  update() {
    this.listener?.();
  }
}

export function usePageDrag(
  enabled: boolean,
  begin: (direction: 1 | -1, drag: Drag) => void,
) {
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    direction?: 1 | -1;
    drag?: Drag;
  } | null>(null);
  function release(e: PointerEvent, cancel = false) {
    const p = pointer.current;
    if (!p || e.pointerId !== p.id) return;
    pointer.current = null;
    if (p.drag) {
      p.drag.released = !cancel && p.drag.progress >= 0.24;
      p.drag.update();
    }
  }
  return {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (
        !enabled ||
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target as Element).closest('dialog')
      )
        return;
      pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const p = pointer.current;
      if (!p || p.id !== e.pointerId) return;
      if (!e.buttons) {
        release(e, true);
        return;
      }
      const dx = p.x - e.clientX;
      if (!p.drag) {
        if (
          !enabled ||
          Math.abs(dx) < 9 ||
          Math.abs(dx) < Math.abs(p.y - e.clientY)
        )
          return;
        p.direction = dx > 0 ? 1 : -1;
        e.currentTarget.setPointerCapture(p.id);
        p.drag = new Drag();
        begin(p.direction, p.drag);
      }
      p.drag.progress = Math.max(
        0.001,
        Math.min(
          0.99,
          (dx * p.direction!) / (e.currentTarget.clientWidth * 0.68),
        ),
      );
      p.drag.update();
    },
    onPointerUp: (e: PointerEvent) => release(e),
    onPointerCancel: (e: PointerEvent) => release(e, true),
    onLostPointerCapture: (e: PointerEvent) => {
      if (e.target === e.currentTarget) release(e, true);
    },
  };
}
