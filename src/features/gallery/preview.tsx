import {
  ChevronDownIcon,
  CodeIcon,
  EyeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  LinkExternalIcon,
  LinkIcon,
} from "@primer/octicons-react";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Group, GroupSeparator } from "@/components/ui/group";
import {
  Menu,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip";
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
import { readParam, writeParams } from "@/lib/url-state";
import { cn } from "@/lib/utils";

import { HighlightedCode, useFileText } from "./code";
import { EntryIcon, copyLink } from "./shared";

const TEXT_KINDS = new Set(["code", "text", "table"]);
const MAX_TEXT_BYTES = 512 * 1024;
const FILL = "h-[min(72vh,48rem)] max-sm:h-full";
const SAFE_BOTTOM = "max-sm:pb-[env(safe-area-inset-bottom)]";
const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 0.3;

const MarkdownPreview = lazy(() =>
  import("./markdown-preview").then((module) => ({
    default: module.MarkdownPreview,
  })),
);

const TablePreview = lazy(() =>
  import("./table-preview").then((module) => ({
    default: module.TablePreview,
  })),
);

function RenderedTable({ entry }: { entry: Entry }) {
  const text = useFileText(entry.href);
  return (
    <div className={cn("w-full", FILL, SAFE_BOTTOM)}>
      {text !== null && (
        <Suspense>
          <TablePreview source={text} className="h-full" />
        </Suspense>
      )}
    </div>
  );
}

function TextPreview({ entry }: { entry: Entry }) {
  const text = useFileText(entry.href);
  return (
    <pre
      className={cn(
        "bg-code text-code-foreground w-full overflow-auto overscroll-contain p-4 font-mono text-[13px] leading-relaxed max-sm:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]",
        FILL,
      )}
    >
      {text !== null && <HighlightedCode code={text} language={entry.ext} />}
    </pre>
  );
}

function RenderedMarkdown({ entry }: { entry: Entry }) {
  const text = useFileText(entry.href);
  return (
    <div
      className={cn(
        "w-full overflow-auto overscroll-contain p-6 max-sm:p-4 max-sm:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]",
        FILL,
      )}
    >
      {text !== null && (
        <Suspense>
          <MarkdownPreview source={text} base={entry.href} />
        </Suspense>
      )}
    </div>
  );
}

type View = "page" | "code";

const VIEWS = [
  { view: "page", label: "Preview", Icon: EyeIcon },
  { view: "code", label: "Raw", Icon: CodeIcon },
] as const;

const isHtml = (entry: Entry) => entry.ext === "html" || entry.ext === "htm";
const isMarkdown = (entry: Entry) =>
  entry.ext === "md" || entry.ext === "markdown";
const isDelimited = (entry: Entry) =>
  entry.ext === "csv" || entry.ext === "tsv";
const hasRawView = (entry: Entry) =>
  (isHtml(entry) ||
    isMarkdown(entry) ||
    isDelimited(entry) ||
    entry.ext === "svg") &&
  entry.size <= MAX_TEXT_BYTES;

function PreviewBody({ entry, view }: { entry: Entry; view: View }) {
  const [loaded, setLoaded] = useState(false);
  if (hasRawView(entry) && view === "code")
    return <TextPreview entry={entry} />;
  if (isDelimited(entry) && entry.size <= MAX_TEXT_BYTES)
    return <RenderedTable entry={entry} />;
  if (isMarkdown(entry) && entry.size <= MAX_TEXT_BYTES)
    return <RenderedMarkdown entry={entry} />;
  if (isHtml(entry))
    return (
      <iframe
        title={entry.name}
        src={entry.href}
        sandbox="allow-scripts allow-forms allow-popups allow-modals"
        className={cn("w-full bg-white", FILL, SAFE_BOTTOM)}
      />
    );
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
    <Empty className={cn(FILL, SAFE_BOTTOM)}>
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

function DownloadMenu({ href }: { href: string }) {
  const group = useRef<HTMLFieldSetElement>(null);
  return (
    <Group ref={group} aria-label="File actions" className="sm:hidden">
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Download"
        render={<a href={href} download />}
      >
        <DownloadIcon />
      </Button>
      <GroupSeparator />
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="More actions"
            />
          }
        >
          <ChevronDownIcon />
        </MenuTrigger>
        <MenuPopup
          anchor={group}
          align="end"
          className="min-w-(--anchor-width)"
        >
          <MenuItem onClick={() => copyLink(href)}>
            <LinkIcon />
            Copy link
          </MenuItem>
          <MenuLinkItem href={href} target="_blank" rel="noopener">
            <LinkExternalIcon />
            Open in new tab
          </MenuLinkItem>
        </MenuPopup>
      </Menu>
    </Group>
  );
}

function FileActions({ href }: { href: string }) {
  return (
    <div className="flex items-center gap-1 max-sm:hidden">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Copy link"
              onClick={() => copyLink(href)}
            />
          }
        >
          <LinkIcon />
        </TooltipTrigger>
        <TooltipPopup>Copy link</TooltipPopup>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Open in new tab"
              render={<a href={href} target="_blank" rel="noopener" />}
            />
          }
        >
          <LinkExternalIcon />
        </TooltipTrigger>
        <TooltipPopup>Open in new tab</TooltipPopup>
      </Tooltip>
      <Button
        variant="outline"
        size="sm"
        className="ms-1"
        render={<a href={href} download />}
      >
        <DownloadIcon />
        Download
      </Button>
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
  const popup = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(() =>
    readParam("raw") ? "code" : "page",
  );

  function changeView(view: View) {
    setView(view);
    writeParams({ raw: view === "code" ? "1" : null });
  }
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
            ref={popup}
            initialFocus={popup}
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
                <div className="flex items-center gap-2 border-b px-2.5 py-2 sm:ps-4 sm:pe-3 max-sm:pt-[calc(--spacing(2)+env(safe-area-inset-top))]">
                  <CommandDialogPrimitive.Close
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Back"
                        className="sm:hidden"
                      />
                    }
                  >
                    <ChevronLeftIcon />
                  </CommandDialogPrimitive.Close>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <CommandDialogPrimitive.Title className="truncate text-sm font-semibold">
                      {entry.name}
                    </CommandDialogPrimitive.Title>
                    <CommandDialogPrimitive.Description className="text-muted-foreground truncate text-xs tabular-nums">
                      {entry.parent && <>{entry.parent} · </>}
                      {kindLabel(entry)} · {formatSize(entry)} ·{" "}
                      {fullDate(entry.mtime)}
                    </CommandDialogPrimitive.Description>
                  </div>
                  {hasRawView(entry) && (
                    <SegmentedControl
                      size="sm"
                      aria-label="View"
                      className="shrink-0"
                    >
                      {VIEWS.map(({ view: option, label, Icon }) => (
                        <Tooltip key={option}>
                          <TooltipTrigger
                            render={
                              <SegmentedControlItem
                                aria-label={label}
                                aria-pressed={view === option}
                                data-pressed={view === option || undefined}
                                className="aspect-square justify-center px-0"
                                onClick={() => changeView(option)}
                              />
                            }
                          >
                            <Icon />
                          </TooltipTrigger>
                          <TooltipPopup>{label}</TooltipPopup>
                        </Tooltip>
                      ))}
                    </SegmentedControl>
                  )}
                  <FileActions href={entry.href} />
                  <DownloadMenu href={entry.href} />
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
                      <PreviewBody entry={entry} view={view} />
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
