import {
  DownloadIcon,
  LinkExternalIcon,
  LinkIcon,
  PlayIcon,
} from "@primer/octicons-react";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuLinkItem,
  ContextMenuPopup,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { isPlainClick, useDirectory } from "@/lib/directory";
import { age, formatSize } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";
import { cn } from "@/lib/utils";

import { EntryIcon, copyLink, followEntry, prefetchProps } from "./shared";

export const FILE_GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]";
export const FOLDER_GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2.5 lg:grid-cols-[repeat(auto-fill,minmax(15.5rem,1fr))]";

function Media({ entry, large = false }: { entry: Entry; large?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const fade = cn(
    "absolute inset-0 size-full object-cover object-top transition-opacity duration-200 ease-snappy",
    loaded ? "opacity-100" : "opacity-0",
  );
  const icon = (
    <span className="flex size-full items-center justify-center">
      <EntryIcon entry={entry} className={large ? "size-14" : "size-10"} />
    </span>
  );

  if (entry.kind === "image") {
    return (
      <>
        {!loaded && icon}
        <img
          src={entry.href}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={fade}
        />
      </>
    );
  }
  if (entry.kind === "video") {
    return (
      <>
        <video
          src={`${entry.href}#t=0.5`}
          preload="metadata"
          muted
          playsInline
          onLoadedData={() => setLoaded(true)}
          className={fade}
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span
            className={cn(
              "flex items-center justify-center rounded-full bg-black/48 text-white backdrop-blur-sm",
              large ? "size-12" : "size-9",
            )}
          >
            <PlayIcon className={cn("ms-0.5", large ? "size-5" : "size-4")} />
          </span>
        </span>
      </>
    );
  }
  return icon;
}

function EntryMenu({
  entry,
  trigger,
  children,
}: {
  entry: Entry;
  trigger: ReactElement;
  children: ReactNode;
}) {
  const { data } = useDirectory();
  const download = entry.isDir
    ? data.allow_archive && `${entry.href}?zip`
    : entry.href;
  return (
    <ContextMenu>
      <ContextMenuTrigger render={trigger}>{children}</ContextMenuTrigger>
      <ContextMenuPopup align="start" className="w-48">
        <ContextMenuItem onClick={() => copyLink(entry.href)}>
          <LinkIcon />
          Copy link
        </ContextMenuItem>
        <ContextMenuLinkItem
          render={<a href={entry.href} target="_blank" rel="noopener" />}
        >
          <LinkExternalIcon />
          Open in new tab
        </ContextMenuLinkItem>
        {download && (
          <ContextMenuLinkItem render={<a href={download} download />}>
            <DownloadIcon />
            Download
          </ContextMenuLinkItem>
        )}
      </ContextMenuPopup>
    </ContextMenu>
  );
}

const PRESSABLE =
  "group/card ease-snappy rounded-xl text-start outline-none transition-[scale] duration-150 active:scale-[0.98] motion-reduce:active:scale-100";

export function Card({
  entry,
  onOpen,
  className,
  mediaClassName,
  meta,
}: {
  entry: Entry;
  onOpen: () => void;
  className?: string;
  mediaClassName?: string;
  meta?: ReactNode;
}) {
  return (
    <EntryMenu
      entry={entry}
      trigger={
        <a
          href={entry.href}
          onClick={(event) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              onOpen();
            }
          }}
          className={cn(PRESSABLE, "flex min-w-0 flex-col gap-2", className)}
        />
      }
    >
      <span
        className={cn(
          "bg-muted group-focus-visible/card:ring-ring group-focus-visible/card:ring-offset-background relative aspect-[4/3] w-full overflow-hidden rounded-xl border shadow-xs/5 group-focus-visible/card:ring-2 group-focus-visible/card:ring-offset-2",
          mediaClassName,
        )}
      >
        <Media entry={entry} />
      </span>
      <span className="flex min-w-0 flex-col px-0.5">
        <span className="truncate text-sm font-[450]">{entry.name}</span>
        <span className="text-muted-foreground truncate text-xs tabular-nums">
          {meta ?? (
            <>
              {entry.parent ? `${entry.parent} · ` : ""}
              {formatSize(entry)} · {age(entry.mtime)}
            </>
          )}
        </span>
      </span>
    </EntryMenu>
  );
}

export function FolderTile({ entry }: { entry: Entry }) {
  return (
    <EntryMenu
      entry={entry}
      trigger={
        <a
          href={entry.href}
          onClick={(event) => followEntry(event, entry)}
          {...prefetchProps(entry.href)}
          className="ease-snappy bg-card hover:bg-accent/50 flex h-14 min-w-0 items-center gap-3 rounded-xl border px-3 shadow-xs/5 outline-none transition-[scale,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100 dark:bg-input/32"
        />
      }
    >
      <EntryIcon entry={entry} className="size-5" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-[450]">
          {entry.parent ? `${entry.parent}/` : ""}
          {entry.name}
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {formatSize(entry)}
        </span>
      </span>
    </EntryMenu>
  );
}

export function Heading({
  children,
  count,
  end,
}: {
  children: ReactNode;
  count?: number;
  end?: ReactNode;
}) {
  return (
    <div className="mb-3 flex min-h-7 items-center gap-2 px-0.5">
      <h2 className="text-muted-foreground flex items-center gap-2 text-sm font-medium sm:text-xs">
        {children}
        {count !== undefined && (
          <span className="tabular-nums opacity-72">{count}</span>
        )}
      </h2>
      {end && <div className="ms-auto flex items-center gap-1">{end}</div>}
    </div>
  );
}

const BONE = "bg-muted rounded-sm";

export function CardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      <div className="bg-muted aspect-[4/3] rounded-xl border" />
      <div className="flex flex-col px-0.5">
        <div className="flex h-5 items-center">
          <div className={cn(BONE, "h-3 w-3/4")} />
        </div>
        <div className="flex h-4 items-center">
          <div className={cn(BONE, "h-2.5 w-1/2")} />
        </div>
      </div>
    </div>
  );
}

export function FolderTileSkeleton() {
  return (
    <div
      aria-hidden
      className="bg-card flex h-14 items-center gap-3 rounded-xl border px-3 shadow-xs/5 dark:bg-input/32"
    >
      <div className={cn(BONE, "size-5")} />
      <div className={cn(BONE, "h-3 w-1/2")} />
    </div>
  );
}

export function HeadingSkeleton() {
  return (
    <div aria-hidden className="mb-3 flex min-h-7 items-center px-0.5">
      <div className={cn(BONE, "h-2.5 w-16")} />
    </div>
  );
}
