import {
  ArrowDownTrayIcon,
  ArrowTopRightOnSquareIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CodeBracketIcon,
  EyeIcon,
} from "@heroicons/react/16/solid";
import { Suspense, lazy, useEffect, useState } from "react";
import type { CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogViewport,
} from "@/components/ui/dialog";
import { Group, GroupSeparator } from "@/components/ui/group";
import { Menu, MenuContent, MenuTrigger } from "@/components/ui/menu";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatSize, fullDate } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";
import { readParam, writeParams } from "@/lib/url-state";
import { cn } from "@/lib/utils";

import { HighlightedCode, useFileText } from "./code";
import {
  EntryMenu,
  EntryMenuItems,
  entryInfo,
  useInfoDialog,
} from "./entry-menu";
import { ImageGestures } from "./image-gestures";
import { mediaSize, preloadMediaSize, rememberMediaSize } from "./media-size";
import type { MediaSize } from "./media-size";
import { EntryIcon, offsetToCard } from "./shared";

const TEXT_KINDS = new Set(["code", "text", "table"]);
const MAX_TEXT_BYTES = 512 * 1024;
const FILL = "h-(--preview-height) max-sm:h-full";
const SAFE_BOTTOM = "max-sm:pb-[env(safe-area-inset-bottom)]";
const INSTANT =
  "transition-none data-starting-style:scale-100 data-starting-style:opacity-100";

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
  { view: "code", label: "Raw", Icon: CodeBracketIcon },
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

const FRAME = "14px";
const MAX_HEIGHT = "(100dvh - 7.5rem)";
const MAX_WIDTH = "(100vw - 4rem)";
const MAX_PAGE_WIDTH = "80rem";

const hasPreview = (entry: Entry) =>
  isHtml(entry) ||
  entry.kind === "image" ||
  entry.kind === "video" ||
  entry.kind === "pdf" ||
  (TEXT_KINDS.has(entry.kind) && entry.size <= MAX_TEXT_BYTES);

const isText = (entry: Entry, view: View) =>
  hasPreview(entry) &&
  (TEXT_KINDS.has(entry.kind) || (hasRawView(entry) && view === "code"));

function previewSize(entry: Entry, view: View, media: MediaSize | null) {
  const raw = hasRawView(entry) && view === "code";
  if (!raw && (entry.kind === "image" || entry.kind === "video")) {
    if (media) {
      const ratio = media.width / media.height;
      const width = `(${MAX_WIDTH} - ${FRAME})`;
      return {
        width: `max(22rem, min(${media.width}px, ${width}, ${MAX_HEIGHT} * ${ratio}) + ${FRAME})`,
        height: `max(8rem, min(${media.height}px, ${MAX_HEIGHT}, ${width} / ${ratio}))`,
      };
    }
  } else if (!raw && !hasPreview(entry)) {
    return { width: "36rem", height: "auto" };
  }
  return {
    width: `min(${MAX_PAGE_WIDTH}, ${MAX_WIDTH})`,
    height: `calc${MAX_HEIGHT}`,
  };
}

function PreviewBody({
  entry,
  view,
  onMediaSize,
}: {
  entry: Entry;
  view: View;
  onMediaSize: (size: MediaSize | null) => void;
}) {
  const [loaded, setLoaded] = useState(() => !!mediaSize(entry));

  function measure(media: HTMLImageElement | HTMLVideoElement) {
    rememberMediaSize(entry, media);
    onMediaSize(mediaSize(entry) ?? null);
  }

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
        className={cn("flex w-full items-center justify-center", FILL)}
      >
        <img
          src={entry.href}
          alt={entry.name}
          onLoad={(event) => {
            measure(event.currentTarget);
            setLoaded(true);
          }}
          draggable={false}
          className={cn(
            "max-h-full max-w-full object-contain transition-opacity duration-200 ease-out data-zoomed:cursor-grab data-zoomed:active:cursor-grabbing",
            entry.ext === "svg" && "size-full",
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
          "flex w-full items-center justify-center max-sm:bg-black",
          FILL,
          SAFE_BOTTOM,
        )}
      >
        <video
          src={entry.href}
          controls
          autoPlay
          playsInline
          onLoadedMetadata={(event) => measure(event.currentTarget)}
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
    <div className="flex h-full items-center gap-8 p-8 max-sm:flex-col max-sm:justify-center max-sm:gap-5 max-sm:pb-[calc(--spacing(24)+env(safe-area-inset-bottom))] max-sm:text-center sm:px-10 sm:pt-6 sm:pb-14">
      <EntryIcon
        entry={entry}
        className="size-32 sm:not-dark:brightness-82"
      />
      <div className="flex min-w-0 flex-col gap-2">
        <DialogTitle className="text-xl font-semibold text-balance wrap-anywhere">
          {entry.name}
        </DialogTitle>
        <DialogDescription
          render={<div />}
          className="text-muted-foreground sm:text-foreground/84 flex flex-col gap-1 text-sm tabular-nums"
        >
          <span>{formatSize(entry)}</span>
          <span>Last modified {fullDate(entry.mtime)}</span>
          {entry.parent && (
            <span className="wrap-anywhere">In {entry.parent}</span>
          )}
        </DialogDescription>
      </div>
    </div>
  );
}

export interface PreviewState {
  list: Entry[];
  index: number;
  instant?: boolean;
}

function usePageZoomed() {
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

function DownloadMenu({ entry }: { entry: Entry }) {
  const { dialog, showInfo } = useInfoDialog(entry);
  const [group, setGroup] = useState<HTMLElement | null>(null);
  return (
    <>
      <Menu>
        <Group ref={setGroup} aria-label="File actions" className="sm:hidden">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Download"
            render={<a href={entry.href} download />}
          >
            <ArrowDownTrayIcon />
          </Button>
          <GroupSeparator />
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
        </Group>
        <MenuContent
          anchor={group}
          align="end"
          className="min-w-(--anchor-width)"
        >
          <EntryMenuItems entry={entry} showInfo={showInfo} />
        </MenuContent>
      </Menu>
      {dialog}
    </>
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
              render={<a href={href} target="_blank" rel="noopener" />}
            />
          }
        >
          <ArrowTopRightOnSquareIcon />
        </TooltipTrigger>
        <TooltipContent>Open in new tab</TooltipContent>
      </Tooltip>
      <Button
        variant="secondary"
        size="sm"
        className="ms-1 bg-black/10 hover:bg-black/14 data-pressed:bg-black/14 [:active,[data-pressed]]:bg-black/18 dark:bg-black/25 dark:hover:bg-black/35 dark:data-pressed:bg-black/35 dark:[:active,[data-pressed]]:bg-black/40"
        render={<a href={href} download />}
      >
        <ArrowDownTrayIcon />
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
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [media, setMedia] = useState<MediaSize | null>(null);
  const [direction, setDirection] = useState(0);
  const [view, setView] = useState<View>(() =>
    readParam("raw") ? "code" : "page",
  );

  function changeView(view: View) {
    setView(view);
    writeParams({ raw: view === "code" ? "1" : null });
  }
  const pageZoomed = usePageZoomed();
  if (state && state !== last) {
    setLast(state);
    setOrigin(offsetToCard(state.list[state.index].href));
  }
  const shown = state ?? last;
  const entry = shown?.list[shown.index];
  const many = (shown?.list.length ?? 0) > 1;
  const size = entry && previewSize(entry, view, mediaSize(entry) ?? media);

  useEffect(() => {
    if (!state) return;
    const { list, index } = state;
    for (const delta of [1, -1]) {
      void preloadMediaSize(list[(index + delta + list.length) % list.length]);
    }
  }, [state]);

  function step(delta: number, animate = false) {
    if (!state) return;
    setDirection(animate ? delta : 0);
    onChange({
      list: state.list,
      index: (state.index + delta + state.list.length) % state.list.length,
    });
  }

  return (
    <Dialog
      open={state !== null}
      onOpenChange={(open) => {
        if (open) return;
        setDirection(0);
        onChange(null);
      }}
    >
      <DialogBackdrop
        className={cn("max-sm:transition-none", state?.instant && INSTANT)}
      />
      <DialogViewport className="px-[max(--spacing(4),env(safe-area-inset-left),env(safe-area-inset-right))] py-4 max-sm:p-0 sm:py-6">
        <DialogContent
          initialFocus="content"
          onKeyDown={(event) => {
            const inside = (event.target as Element).closest(
              "[role=dialog], [role=menu]",
            );
            if (event.defaultPrevented || inside !== event.currentTarget) return;
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              step(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
          data-from-card={origin && !state?.instant ? "" : undefined}
          style={
            {
              "--from-x": `${origin?.x ?? 0}px`,
              "--from-y": `${origin?.y ?? 0}px`,
              "--preview-width": size?.width,
              "--preview-height": size?.height,
            } as CSSProperties
          }
          className={cn(
            "sm:w-(--preview-width) sm:rounded-[calc(var(--radius-lg)+9px*var(--radius-gap))] sm:border-white/80 sm:not-dark:ring-1 sm:not-dark:ring-black/16 sm:bg-neutral-100/76 sm:backdrop-blur-2xl sm:backdrop-brightness-140 sm:backdrop-saturate-160 sm:dark:border-white/16 sm:dark:bg-neutral-700/60 max-sm:h-full max-sm:max-w-none max-sm:transition-none max-sm:data-starting-style:scale-100 max-sm:data-starting-style:opacity-100 max-sm:rounded-none max-sm:border-0 max-sm:shadow-none",
            state?.instant && INSTANT,
          )}
        >
          {entry && shown && (
            <>
              <EntryMenu
                entry={entry}
                trigger={
                  <div
                    tabIndex={-1}
                    className={cn(
                      "flex items-center gap-2 px-2.5 outline-none py-2 max-sm:h-[calc(--spacing(12.5)+env(safe-area-inset-top))] max-sm:pt-[env(safe-area-inset-top)] max-sm:pb-0 sm:h-11 sm:ps-2.5 sm:pe-2",
                      hasPreview(entry) && "max-sm:border-b",
                    )}
                  />
                }
              >
                <DialogClose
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
                </DialogClose>
                <div className="flex min-w-0 flex-1">
                  {hasPreview(entry) && (
                    <>
                      <DialogTitle
                        title={entry.name}
                        className="truncate px-1.5 text-sm font-semibold"
                      >
                        {entry.name}
                      </DialogTitle>
                      <DialogDescription className="sr-only">
                        {entryInfo(entry)
                          .map(([, value]) => value)
                          .join(" · ")}
                      </DialogDescription>
                    </>
                  )}
                </div>
                {hasRawView(entry) && (
                  <SegmentedControl
                    size="sm"
                    aria-label="View"
                    className="shrink-0"
                    value={view}
                    onValueChange={(next) => next && changeView(next)}
                  >
                    {VIEWS.map(({ view: option, label, Icon }) => (
                      <Tooltip key={option}>
                        <TooltipTrigger
                          render={
                            <SegmentedControlItem
                              value={option}
                              className="aspect-square justify-center px-0"
                              onMouseDown={(event) => event.preventDefault()}
                            />
                          }
                        >
                          <Icon />
                        </TooltipTrigger>
                        <TooltipContent>{label}</TooltipContent>
                      </Tooltip>
                    ))}
                  </SegmentedControl>
                )}
                <FileActions href={entry.href} />
                <DownloadMenu entry={entry} />
              </EntryMenu>
              <EntryMenu
                entry={entry}
                disabled={isText(entry, view)}
                trigger={
                  <div
                    tabIndex={-1}
                    className={cn(
                      "relative flex min-h-0 flex-1 flex-col overflow-hidden outline-none",
                      hasPreview(entry) &&
                        "bg-popover sm:ring-border sm:mx-1.5 sm:mb-1.5 sm:rounded-[calc(var(--radius-lg)+2px*var(--radius-gap))] sm:shadow-xs/5 sm:ring-1",
                    )}
                  />
                }
              >
                <ImageGestures
                  swipeable={many && entry.kind === "image" && !pageZoomed}
                  zoomable={
                    entry.kind === "image" && !isText(entry, view) && !pageZoomed
                  }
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
                    <PreviewBody
                      entry={entry}
                      view={view}
                      onMediaSize={setMedia}
                    />
                  </div>
                </ImageGestures>
              </EntryMenu>
            </>
          )}
        </DialogContent>
      </DialogViewport>
    </Dialog>
  );
}
