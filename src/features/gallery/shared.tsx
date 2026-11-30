import {
  CheckIcon,
  FileCodeIcon,
  FileDirectoryFillIcon,
  FileDirectorySymlinkIcon,
  FileIcon,
  FileMediaIcon,
  FileZipIcon,
  LinkIcon,
  MarkdownIcon,
  TableIcon,
  UnmuteIcon,
  VideoIcon,
} from "@primer/octicons-react";
import type { Icon } from "@primer/octicons-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip";
import { isPlainClick, openDir, prefetch } from "@/lib/directory";
import { crumbs } from "@/lib/dufs";
import type { Entry, FileKind, IndexData } from "@/lib/dufs";
import { cn } from "@/lib/utils";

const KIND_ICONS: Record<FileKind, Icon> = {
  folder: FileDirectoryFillIcon,
  image: FileMediaIcon,
  video: VideoIcon,
  audio: UnmuteIcon,
  pdf: FileIcon,
  code: FileCodeIcon,
  text: MarkdownIcon,
  table: TableIcon,
  archive: FileZipIcon,
  other: FileIcon,
};

export function EntryIcon({
  entry,
  className,
}: {
  entry: Entry;
  className?: string;
}) {
  const Glyph =
    entry.isDir && entry.isSymlink
      ? FileDirectorySymlinkIcon
      : KIND_ICONS[entry.kind];
  return (
    <Glyph
      aria-hidden
      className={cn(
        "size-4 shrink-0",
        entry.isDir ? "text-info-foreground" : "text-muted-foreground",
        className,
      )}
    />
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
              last ? "shrink" : "min-w-16 shrink-[8] max-sm:hidden",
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

export function useCopied() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);
  return {
    copied,
    copy(href: string) {
      void navigator.clipboard.writeText(new URL(href, location.href).href);
      setCopied(true);
    },
  };
}

export function CopyLinkButton({
  href,
  className,
  size = "icon-xs",
  ...props
}: { href: string } & ButtonProps) {
  const { copied, copy } = useCopied();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size={size}
            aria-label="Copy link"
            className={className}
            onClick={(event: React.MouseEvent) => {
              event.stopPropagation();
              copy(href);
            }}
            {...props}
          />
        }
      >
        <span
          key={String(copied)}
          className={cn(
            "inline-flex",
            copied && "animate-pop motion-reduce:animate-none",
          )}
        >
          {copied ? (
            <CheckIcon className="text-success-foreground" />
          ) : (
            <LinkIcon />
          )}
        </span>
      </TooltipTrigger>
      <TooltipPopup>{copied ? "Copied" : "Copy link"}</TooltipPopup>
    </Tooltip>
  );
}
