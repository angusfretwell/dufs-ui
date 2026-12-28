import { useEffect, useRef } from "react";
import type { PointerEvent, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { useImageZoom } from "./image-zoom";
import type { Point, Zoom } from "./image-zoom";

const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 0.3;
const GLIDE_VELOCITY = 0.1;
const WHEEL_LINE = 16;

interface Sample extends Point {
  time: number;
}

type Gesture =
  | { type: "swipe"; start: Point; locked: boolean; samples: Sample[] }
  | { type: "pan"; start: Point; from: Zoom; samples: Sample[] }
  | { type: "pinch"; start: Point; from: Zoom; spread: number; at: Point };

interface SafariGestureEvent extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const sample = (event: PointerEvent): Sample => ({
  x: event.clientX,
  y: event.clientY,
  time: event.timeStamp,
});

const recent = (samples: Sample[], time: number) =>
  samples.filter((sample) => time - sample.time < 100);

function velocity(samples: Sample[], end: Sample): Point {
  const [first] = recent(samples, end.time);
  if (!first) return { x: 0, y: 0 };
  const elapsed = Math.max(end.time - first.time, 1);
  return { x: (end.x - first.x) / elapsed, y: (end.y - first.y) / elapsed };
}

export function ImageGestures({
  swipeable,
  zoomable,
  onSwipe,
  children,
}: {
  swipeable: boolean;
  zoomable: boolean;
  onSwipe: (delta: number) => void;
  children: ReactNode;
}) {
  const zoom = useImageZoom();
  const { stage } = zoom;
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);

  useEffect(() => {
    const element = stage.current;
    if (!element || !zoomable) return;

    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey && zoom.get().scale <= 1) return;
      event.preventDefault();
      zoom.hold();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE : 1;
      const from = zoom.get();
      // Browsers report a trackpad pinch as a wheel event with ctrlKey set.
      if (event.ctrlKey) {
        const delta = Math.max(-25, Math.min(event.deltaY * unit, 25));
        const scale = from.scale * Math.exp(-delta / 100);
        zoom.zoomTo(from, zoom.toLocal(event), scale);
      } else {
        zoom.panTo(
          from.x - event.deltaX * unit,
          from.y - event.deltaY * unit,
        );
      }
    }

    // Safari has its own events for a trackpad pinch, and also sends them for touch.
    let from: Zoom | null = null;
    function onGestureStart(event: Event) {
      event.preventDefault();
      zoom.hold();
      from = pointers.current.size ? null : zoom.get();
    }
    function onGestureChange(event: Event) {
      event.preventDefault();
      const pinch = event as SafariGestureEvent;
      if (from)
        zoom.zoomTo(from, zoom.toLocal(pinch), from.scale * pinch.scale);
    }

    function onResize() {
      if (!gesture.current) zoom.settle();
    }

    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("gesturestart", onGestureStart);
    element.addEventListener("gesturechange", onGestureChange);
    window.addEventListener("resize", onResize);
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("gesturestart", onGestureStart);
      element.removeEventListener("gesturechange", onGestureChange);
      window.removeEventListener("resize", onResize);
    };
    // `zoom` only holds refs, so a listener from an earlier render still works.
  }, [zoomable]);

  function slide(offset: number, animate: boolean) {
    const element = stage.current;
    if (!element) return;
    element.style.transition = animate
      ? "translate 200ms var(--ease-snappy)"
      : "none";
    element.style.translate = offset ? `${offset}px 0` : "";
  }

  function pinchPoints() {
    const [a, b] = [...pointers.current.values()];
    return {
      at: zoom.toLocal({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }),
      spread: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
    };
  }

  function startPan(start: Sample) {
    gesture.current = {
      type: "pan",
      start,
      from: zoom.get(),
      samples: [start],
    };
  }

  function onPointerDown(event: PointerEvent) {
    const mouse = event.pointerType === "mouse";
    if (event.isPrimary) pointers.current.clear();
    if (!swipeable && !zoomable) return;
    if (mouse && (event.button !== 0 || zoom.get().scale <= 1)) return;
    if (pointers.current.size === 2) return;

    const start = sample(event);
    pointers.current.set(event.pointerId, start);
    if (zoomable) zoom.hold();

    if (pointers.current.size === 2) {
      if (!zoomable) return;
      const from = { ...zoom.get() };
      const previous = gesture.current;
      if (previous?.type === "swipe" && previous.locked) {
        from.x += previous.samples.at(-1)!.x - previous.start.x;
        slide(0, false);
      }
      stage.current?.setPointerCapture(event.pointerId);
      const { at, spread } = pinchPoints();
      gesture.current = { type: "pinch", start: at, at, from, spread };
    } else if (zoom.get().scale > 1) {
      stage.current?.setPointerCapture(event.pointerId);
      startPan(start);
    } else {
      zoom.settle();
      gesture.current = swipeable
        ? { type: "swipe", start, locked: false, samples: [start] }
        : null;
    }
  }

  function onPointerMove(event: PointerEvent) {
    if (!pointers.current.has(event.pointerId)) return;
    const point = sample(event);
    pointers.current.set(event.pointerId, point);
    const current = gesture.current;
    if (!current) return;

    if (current.type === "pinch") {
      const { at, spread } = pinchPoints();
      current.at = at;
      const scale = (current.from.scale * spread) / current.spread;
      zoom.pinchTo(current.from, current.start, at, scale);
      return;
    }

    const dx = point.x - current.start.x;
    const dy = point.y - current.start.y;
    if (current.type === "swipe" && !current.locked) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      current.locked = true;
      stage.current?.setPointerCapture(event.pointerId);
    }
    current.samples = [...recent(current.samples, point.time), point];
    if (current.type === "swipe") slide(dx, false);
    else zoom.dragTo(current.from.x + dx, current.from.y + dy);
  }

  function onPointerUp(event: PointerEvent) {
    if (!pointers.current.delete(event.pointerId)) return;
    const current = gesture.current;
    gesture.current = null;
    if (!current) return;
    const end = sample(event);

    if (current.type === "pinch") {
      const [rest] = pointers.current.values();
      if (!zoom.settle(current.at) && rest && zoom.get().scale > 1)
        startPan({ ...rest, time: end.time });
      return;
    }

    const speed = velocity(current.samples, end);
    if (current.type === "pan") {
      if (Math.hypot(speed.x, speed.y) > GLIDE_VELOCITY) zoom.glide(speed);
      else zoom.settle();
      return;
    }

    if (!current.locked) return;
    const dx = end.x - current.start.x;
    const flicked =
      Math.abs(speed.x) > SWIPE_VELOCITY &&
      Math.sign(speed.x) === Math.sign(dx);
    if (Math.abs(dx) >= SWIPE_DISTANCE || flicked) {
      slide(0, false);
      onSwipe(dx < 0 ? 1 : -1);
    } else {
      slide(0, true);
    }
  }

  function onPointerCancel(event: PointerEvent) {
    if (!pointers.current.delete(event.pointerId)) return;
    if (gesture.current?.type === "swipe") slide(0, true);
    else if (gesture.current) zoom.settle();
    gesture.current = null;
  }

  return (
    <div
      ref={stage}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={cn(
        "max-sm:min-h-0 max-sm:flex-1",
        swipeable && "touch-pan-y touch-pinch-zoom",
        zoomable && "touch-none",
      )}
    >
      {children}
    </div>
  );
}
