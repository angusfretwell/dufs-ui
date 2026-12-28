import { ArrowUpRightIcon } from "@heroicons/react/16/solid";
import { FolderIcon } from "@heroicons/react/20/solid";
import {
  FileIcon,
  SUPPORTED_FILE_TYPES,
} from "@untitledui/file-icons/dist/FileIcon";
import { lazy } from "react";

import { Button } from "@/components/ui/button";
import { isPlainClick, openDir, prefetch } from "@/lib/directory";
import { crumbs } from "@/lib/dufs";
import type { Entry, FileKind, IndexData } from "@/lib/dufs";
import { cn } from "@/lib/utils";

const KIND_FILE_TYPES: Record<FileKind, string> = {
  folder: "folder",
  image: "image",
  video: "video",
  audio: "audio",
  pdf: "pdf",
  code: "code",
  text: "document",
  table: "spreadsheets",
  archive: "zip",
  other: "empty",
};

export const MAX_TEXT_BYTES = 512 * 1024;

export const isHtml = (entry: Entry) =>
  entry.ext === "html" || entry.ext === "htm";
export const isMarkdown = (entry: Entry) =>
  entry.ext === "md" || entry.ext === "markdown";
export const hasMarkdownPreview = (entry: Entry) =>
  isMarkdown(entry) && entry.size <= MAX_TEXT_BYTES;

export const MarkdownPreview = lazy(() =>
  import("./markdown-preview").then((module) => ({
    default: module.MarkdownPreview,
  })),
);

function fileType(entry: Entry) {
  return (SUPPORTED_FILE_TYPES as readonly string[]).includes(entry.ext)
    ? entry.ext
    : KIND_FILE_TYPES[entry.kind];
}

export function EntryIcon({
  entry,
  className,
}: {
  entry: Entry;
  className?: string;
}) {
  if (entry.isDir) {
    return (
      <span
        aria-hidden
        className={cn(
          "text-info-foreground relative inline-block size-4 shrink-0",
          className,
        )}
      >
        <FolderIcon className="size-full" />
        {entry.isSymlink && (
          <ArrowUpRightIcon className="text-card absolute inset-x-1/4 top-[42%] size-1/2" />
        )}
      </span>
    );
  }
  const type = fileType(entry);
  return (
    <>
      <FileIcon
        type={type}
        className={cn("size-4 shrink-0 dark:hidden", className)}
      />
      <FileIcon
        type={type}
        theme="dark"
        className={cn("size-4 shrink-0 not-dark:hidden", className)}
      />
    </>
  );
}

export function followEntry(event: React.MouseEvent, entry: Entry) {
  if (entry.isDir && isPlainClick(event)) {
    event.preventDefault();
    openDir(entry.href);
  }
}

export function prefetchProps(href: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    onPointerEnter: () => {
      timer = setTimeout(() => prefetch(href), 80);
    },
    onPointerLeave: () => clearTimeout(timer),
    onPointerDown: () => prefetch(href),
  };
}

export function Breadcrumbs({
  data,
  className,
}: {
  data: IndexData;
  className?: string;
}) {
  const trail = crumbs(data);
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex min-w-0 items-center", className)}
    >
      {trail.map((crumb, index) => {
        const last = index === trail.length - 1;
        return (
          <span
            key={crumb.href}
            className={cn(
              "flex min-w-0 items-center",
              last ? "shrink" : "max-w-max shrink-0 grow basis-16 max-sm:hidden",
              index === trail.length - 2 && "max-sm:flex",
            )}
          >
            {index > 0 && (
              <span className="text-muted-foreground/56 shrink-0 px-0.5 select-none">
                /
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-current={last ? "page" : undefined}
              className={cn(
                "min-w-0 shrink px-1.5",
                last ? "font-semibold" : "text-muted-foreground font-normal",
              )}
              render={<a href={crumb.href} />}
              {...(!last && prefetchProps(crumb.href))}
              onClick={(event: React.MouseEvent) => {
                if (isPlainClick(event)) {
                  event.preventDefault();
                  if (!last) openDir(crumb.href);
                }
              }}
            >
              <span className="truncate" title={crumb.name}>
                {crumb.name}
              </span>
            </Button>
          </span>
        );
      })}
    </nav>
  );
}

export function copyLink(href: string) {
  void navigator.clipboard.writeText(new URL(href, location.href).href);
}

const onScreen = ({ top, bottom, left, right }: DOMRect) =>
  bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;

// A file can have a card in both the shelf and the grid, so prefer the one that was clicked.
export function offsetToCard(href: string) {
  const cards = [...document.querySelectorAll("main a")].filter(
    (link) => link.getAttribute("href") === href,
  );
  const active = cards.find((card) => card === document.activeElement);
  const rect = (active ? [active] : cards)
    .map((card) => (card.firstElementChild ?? card).getBoundingClientRect())
    .find(onScreen);
  return rect
    ? {
        x: rect.left + rect.width / 2 - innerWidth / 2,
        y: rect.top + rect.height / 2 - innerHeight / 2,
      }
    : null;
}
