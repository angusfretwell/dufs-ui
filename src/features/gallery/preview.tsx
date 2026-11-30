import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  LinkExternalIcon,
  XIcon,
} from "@primer/octicons-react";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandDialogBackdrop,
  CommandDialogPortal,
  CommandDialogPrimitive,
  CommandDialogViewport,
} from "@/components/ui/command";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { formatSize, fullDate, kindLabel } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";
import { cn } from "@/lib/utils";

import { CopyLinkButton, EntryIcon } from "./shared";

const TEXT_KINDS = new Set(["code", "text", "table"]);
const MAX_TEXT_BYTES = 512 * 1024;
const FILL = "h-[min(72vh,48rem)] max-sm:h-full";
const SAFE_BOTTOM = "max-sm:pb-[env(safe-area-inset-bottom)]";
const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 0.3;

function TextPreview({ entry }: { entry: Entry }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(entry.href, { signal: controller.signal })
      .then((response) => response.text())
      .then(setText)
      .catch(() => {});
    return () => controller.abort();
  }, [entry.href]);
  return (
    <pre
      className={cn(
        "bg-code text-code-foreground h-[min(70vh,40rem)] w-full overflow-auto overscroll-contain p-4 font-mono text-[13px] leading-relaxed max-sm:h-full max-sm:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]",
      )}
    >
      {text ?? ""}
    </pre>
  );
}

function PreviewBody({ entry }: { entry: Entry }) {
  const [loaded, setLoaded] = useState(false);
  if (entry.kind === "image") {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-center bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] bg-size-[16px_16px] p-4 max-sm:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]",
          FILL,
        )}
      >
        <img
          src={entry.href}
          alt={entry.name}
          onLoad={() => setLoaded(true)}
          draggable={false}
          className={cn(
            "max-h-full max-w-full rounded-md object-contain shadow-lg/10 transition-opacity duration-200 ease-out",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    );
  }
  if (entry.kind === "video") {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-center bg-black",
          FILL,
          SAFE_BOTTOM,
        )}
      >
        <video
          src={entry.href}
          controls
          autoPlay
          playsInline
          className="max-h-full max-w-full"
        />
      </div>
    );
  }
  if (entry.kind === "pdf")
    return (
      <iframe
        title={entry.name}
        src={entry.href}
        className={cn("w-full bg-white", FILL, SAFE_BOTTOM)}
      />
    );
  if (TEXT_KINDS.has(entry.kind) && entry.size <= MAX_TEXT_BYTES)
    return <TextPreview entry={entry} />;
  return (
    <Empty className={cn("h-[min(50vh,24rem)] max-sm:h-full", SAFE_BOTTOM)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <EntryIcon entry={entry} />
        </EmptyMedia>
        <EmptyTitle>No preview for {kindLabel(entry)} files</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button
          size="sm"
          variant="outline"
          render={<a href={entry.href} download />}
        >
          <DownloadIcon />
          Download {formatSize(entry)}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

export interface PreviewState {
  list: Entry[];
  index: number;
}

function useZoomed() {
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setZoomed(viewport.scale > 1.01);
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);
  return zoomed;
}

function Swipeable({
  enabled,
  onSwipe,
  children,
}: {
  enabled: boolean;
  onSwipe: (delta: number) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    locked: boolean;
    samples: { x: number; time: number }[];
  } | null>(null);

  function move(offset: number, animate: boolean) {
    const element = ref.current;
    if (!element) return;
    element.style.transition = animate
      ? "translate 200ms var(--ease-snappy)"
      : "none";
    element.style.translate = offset ? `${offset}px 0` : "";
  }

  function onPointerDown(event: PointerEvent) {
    if (!enabled || event.pointerType === "mouse" || !event.isPrimary) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      locked: false,
      samples: [{ x: event.clientX, time: event.timeStamp }],
    };
  }

  function onPointerMove(event: PointerEvent) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.locked) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      current.locked = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    current.samples = [
      ...current.samples.filter(
        (sample) => event.timeStamp - sample.time < 100,
      ),
      { x: event.clientX, time: event.timeStamp },
    ];
    move(dx, false);
  }

  function onPointerUp(event: PointerEvent) {
    const current = drag.current;
    drag.current = null;
    if (!current?.locked || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const [first] = current.samples;
    const velocity =
      (event.clientX - first.x) / Math.max(event.timeStamp - first.time, 1);
    const flicked =
      Math.abs(velocity) > SWIPE_VELOCITY &&
      Math.sign(velocity) === Math.sign(dx);
    if (Math.abs(dx) >= SWIPE_DISTANCE || flicked) {
      move(0, false);
      onSwipe(dx < 0 ? 1 : -1);
    } else {
      move(0, true);
    }
  }

  function onPointerCancel() {
    if (drag.current?.locked) move(0, true);
    drag.current = null;
  }

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={cn(
        "max-sm:min-h-0 max-sm:flex-1",
        enabled && "touch-pan-y touch-pinch-zoom",
      )}
    >
      {children}
    </div>
  );
}

export function Preview({
  state,
  onChange,
}: {
  state: PreviewState | null;
  onChange: (state: PreviewState | null) => void;
}) {
  const [last, setLast] = useState(state);
  const [direction, setDirection] = useState(0);
  const zoomed = useZoomed();
  if (state && state !== last) setLast(state);
  const shown = state ?? last;
  const entry = shown?.list[shown.index];
  const many = (shown?.list.length ?? 0) > 1;

  function step(delta: number, animate = false) {
    if (!state) return;
    setDirection(animate ? delta : 0);
    onChange({
      list: state.list,
      index: (state.index + delta + state.list.length) % state.list.length,
    });
  }

  return (
    <CommandDialog
      open={state !== null}
      onOpenChange={(open) => {
        if (open) return;
        setDirection(0);
        onChange(null);
      }}
    >
      <CommandDialogPortal>
        <CommandDialogBackdrop />
        <CommandDialogViewport className="justify-center px-[max(--spacing(4),env(safe-area-inset-left),env(safe-area-inset-right))] py-4 max-sm:p-0 sm:py-6">
          <CommandDialogPrimitive.Popup
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                step(event.key === "ArrowRight" ? 1 : -1);
              }
            }}
            className="bg-popover text-popover-foreground relative flex w-full max-w-5xl min-w-0 flex-col overflow-hidden rounded-2xl border shadow-lg/5 transition-[scale,opacity] duration-200 ease-snappy outline-none not-dark:bg-clip-padding data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-98 data-starting-style:opacity-0 max-sm:h-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0 max-sm:shadow-none"
          >
            {entry && shown && (
              <>
                <div className="flex items-center gap-3 border-b py-2 ps-4 pe-2 max-sm:pt-[calc(--spacing(2)+env(safe-area-inset-top))]">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <CommandDialogPrimitive.Title className="truncate text-sm font-semibold">
                      {entry.name}
                    </CommandDialogPrimitive.Title>
                    <CommandDialogPrimitive.Description className="text-muted-foreground truncate text-xs tabular-nums">
                      {entry.parent && <>{entry.parent} · </>}
                      {kindLabel(entry)} · {formatSize(entry)} ·{" "}
                      {fullDate(entry.mtime)}
                      {shown.list.length > 1 && (
                        <>
                          {" "}
                          · {shown.index + 1} of {shown.list.length}
                        </>
                      )}
                    </CommandDialogPrimitive.Description>
                  </div>
                  <CopyLinkButton href={entry.href} size="icon-sm" />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Open in new tab"
                    render={
                      <a href={entry.href} target="_blank" rel="noopener" />
                    }
                  >
                    <LinkExternalIcon />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="max-sm:hidden"
                    render={<a href={entry.href} download />}
                  >
                    <DownloadIcon />
                    Download
                  </Button>
                  <CommandDialogPrimitive.Close
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Close"
                      />
                    }
                  >
                    <XIcon />
                  </CommandDialogPrimitive.Close>
                </div>
                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                  <Swipeable
                    enabled={many && entry.kind === "image" && !zoomed}
                    onSwipe={(delta) => step(delta, true)}
                  >
                    <div
                      key={entry.key}
                      className={cn(
                        "h-full",
                        direction > 0 && "animate-slide-forward",
                        direction < 0 && "animate-slide-back",
                      )}
                    >
                      <PreviewBody entry={entry} />
                    </div>
                  </Swipeable>
                  {many && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Previous"
                        className="absolute inset-s-3 top-1/2 -translate-y-1/2 rounded-full"
                        onClick={() => step(-1)}
                      >
                        <ChevronLeftIcon />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Next"
                        className="absolute inset-e-3 top-1/2 -translate-y-1/2 rounded-full"
                        onClick={() => step(1)}
                      >
                        <ChevronRightIcon />
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </CommandDialogPrimitive.Popup>
        </CommandDialogViewport>
      </CommandDialogPortal>
    </CommandDialog>
  );
}
