import { useRef } from "react";

const MAX_SCALE = 5;
const MOMENTUM = 180;
const SETTLE = "250ms var(--ease-snappy)";
const GLIDE = "800ms var(--ease-snappy)";

export interface Point {
  x: number;
  y: number;
}

export interface Zoom extends Point {
  scale: number;
}

const UNZOOMED: Zoom = { x: 0, y: 0, scale: 1 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function resist(value: number, min: number, max: number) {
  const limited = clamp(value, min, max);
  return limited + (value - limited) * 0.35;
}

const scaleAbout = (from: Zoom, start: Point, scale: number, end = start) => ({
  x: end.x - ((start.x - from.x) / from.scale) * scale,
  y: end.y - ((start.y - from.y) / from.scale) * scale,
  scale,
});

/** Zooms and moves the image inside a stage. Points are relative to the stage's centre. */
export function useImageZoom() {
  const stage = useRef<HTMLDivElement>(null);
  const current = useRef<{ image: HTMLImageElement | null; zoom: Zoom }>({
    image: null,
    zoom: UNZOOMED,
  });

  function image() {
    const element = stage.current?.querySelector("img") ?? null;
    if (element !== current.current.image)
      current.current = { image: element, zoom: UNZOOMED };
    return element;
  }

  function get() {
    image();
    return current.current.zoom;
  }

  function set(zoom: Zoom, transition?: string) {
    const element = image();
    if (!element) return;
    current.current.zoom = zoom;
    const animated =
      transition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.style.transition = animated
      ? `translate ${transition}, scale ${transition}`
      : "";
    element.style.translate = `${zoom.x}px ${zoom.y}px`;
    element.style.scale = `${zoom.scale}`;
    element.toggleAttribute("data-zoomed", zoom.scale > 1);
  }

  function limits(scale: number) {
    const element = image();
    if (!element || !stage.current) return { x: 0, y: 0, scale: 1 };
    const { offsetWidth, offsetHeight, naturalWidth, naturalHeight } = element;
    const ratio = naturalWidth / naturalHeight || 1;
    const width = Math.min(offsetWidth, offsetHeight * ratio);
    const height = Math.min(offsetHeight, offsetWidth / ratio);
    return {
      x: Math.max(0, (width * scale - stage.current.clientWidth) / 2),
      y: Math.max(0, (height * scale - stage.current.clientHeight) / 2),
      scale: Math.max(MAX_SCALE, naturalWidth / (width || Infinity)),
    };
  }

  function bound(zoom: Zoom, keep = clamp) {
    const { x, y } = limits(zoom.scale);
    return { ...zoom, x: keep(zoom.x, -x, x), y: keep(zoom.y, -y, y) };
  }

  return {
    stage,
    get,

    toLocal(event: { clientX: number; clientY: number }): Point {
      const rect = stage.current!.getBoundingClientRect();
      return {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      };
    },

    /** Stops a running transition where it is, so a new gesture can take over. */
    hold() {
      const element = image();
      if (!element?.style.transition) return;
      const { translate, scale } = getComputedStyle(element);
      const [x, y] = translate.split(" ").map(parseFloat);
      set({ x: x || 0, y: y || 0, scale: parseFloat(scale) || 1 });
    },

    zoomTo(from: Zoom, point: Point, scale: number) {
      const next = clamp(scale, 1, limits(1).scale);
      set(bound(scaleAbout(from, point, next)));
    },

    pinchTo(from: Zoom, start: Point, end: Point, scale: number) {
      const next = resist(scale, 1, limits(1).scale);
      set(scaleAbout(from, start, next, end));
    },

    panTo(x: number, y: number) {
      set(bound({ ...get(), x, y }));
    },

    dragTo(x: number, y: number) {
      set(bound({ ...get(), x, y }, resist));
    },

    /** Eases back inside the limits. Returns false when nothing had to move. */
    settle(point: Point = UNZOOMED) {
      const zoom = get();
      const scale = clamp(zoom.scale, 1, limits(1).scale);
      const next = bound(scaleAbout(zoom, point, scale));
      const moved = Math.hypot(next.x - zoom.x, next.y - zoom.y) > 0.5;
      if (!moved && scale === zoom.scale) return false;
      set(next, SETTLE);
      return true;
    },

    glide(velocity: Point) {
      const zoom = get();
      const x = zoom.x + velocity.x * MOMENTUM;
      const y = zoom.y + velocity.y * MOMENTUM;
      set(bound({ ...zoom, x, y }), GLIDE);
    },
  };
}
