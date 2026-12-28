import {
  ArrowDownTrayIcon,
  ArrowTopRightOnSquareIcon,
  FolderIcon,
  InformationCircleIcon,
  LinkIcon,
  XMarkIcon,
} from "@heroicons/react/16/solid";
import { Fragment, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogViewport,
} from "@/components/ui/dialog";
import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuSeparator,
} from "@/components/ui/menu";
import { openDir, useDirectory } from "@/lib/directory";
import { formatSize, fullDate, kindLabel } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";

import { EntryIcon, copyLink } from "./shared";

const folderOf = ({ href }: Entry) =>
  href.slice(0, href.lastIndexOf("/", href.length - 2) + 1);

export const entryInfo = (entry: Entry) => [
  ...(entry.parent ? [["Folder", entry.parent]] : []),
  ["Kind", kindLabel(entry)],
  [entry.isDir ? "Contains" : "Size", formatSize(entry)],
  ["Modified", fullDate(entry.mtime)],
];

export function useInfoDialog(entry: Entry) {
  const [open, setOpen] = useState<boolean | null>(null);
  const dialog = open !== null && (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogBackdrop />
      <DialogViewport className="p-4">
        <DialogContent initialFocus="content" className="max-w-80 p-4">
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close"
                className="absolute end-2 top-2"
              />
            }
          >
            <XMarkIcon />
          </DialogClose>
          <div className="flex items-center gap-3 pe-8">
            <EntryIcon entry={entry} className="size-10" />
            <DialogTitle className="min-w-0 text-sm font-semibold wrap-anywhere">
              {entry.name}
              <span className="sr-only"> info</span>
            </DialogTitle>
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {entryInfo(entry).map(([label, value]) => (
              <Fragment key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="wrap-anywhere tabular-nums">{value}</dd>
              </Fragment>
            ))}
          </dl>
        </DialogContent>
      </DialogViewport>
    </Dialog>
  );
  return { dialog, showInfo: () => setOpen(true) };
}

export function EntryMenuItems({
  entry,
  download,
  showInfo,
}: {
  entry: Entry;
  download?: string | false;
  showInfo: () => void;
}) {
  const { base } = useDirectory();
  const folder = folderOf(entry);
  return (
    <>
      <MenuItem render={<a href={entry.href} target="_blank" rel="noopener" />}>
        <ArrowTopRightOnSquareIcon />
        Open in new tab
      </MenuItem>
      {!entry.isDir && folder !== base && (
        <MenuItem onSelect={() => openDir(folder)}>
          <FolderIcon />
          Open folder
        </MenuItem>
      )}
      <MenuSeparator />
      <MenuItem onSelect={() => copyLink(entry.href)}>
        <LinkIcon />
        Copy link
      </MenuItem>
      {download && (
        <>
          <MenuItem render={<a href={download} download />}>
            <ArrowDownTrayIcon />
            Download
          </MenuItem>
          <MenuSeparator />
        </>
      )}
      <MenuItem onSelect={showInfo}>
        <InformationCircleIcon />
        Get info
      </MenuItem>
    </>
  );
}

export function EntryMenu({
  entry,
  trigger,
  disabled,
  children,
}: {
  entry: Entry;
  trigger: ReactElement;
  disabled?: boolean;
  children: ReactNode;
}) {
  const { data } = useDirectory();
  const { dialog, showInfo } = useInfoDialog(entry);
  const touch = useRef({ fingers: 0, opened: false, endedAt: 0 });
  const download = entry.isDir
    ? data.allow_archive && `${entry.href}?zip`
    : entry.href;
  return (
    <>
      <Menu
        onOpenChange={(open, details) => {
          const { fingers, opened, endedAt } = touch.current;
          if (open) {
            if (fingers > 1) details.cancel();
            else touch.current.opened = fingers === 1;
          } else if (
            // Inside a dialog, lifting the finger that opened the menu counts as an outside press.
            details.reason === "outside-press" &&
            opened &&
            performance.now() - endedAt < 100
          ) {
            details.cancel();
          }
        }}
      >
        <MenuContextTrigger
          render={trigger}
          disabled={disabled}
          onTouchStart={(event) => {
            touch.current.fingers = event.touches.length;
            touch.current.opened = false;
          }}
          onTouchEnd={(event) => {
            touch.current.fingers = event.touches.length;
            touch.current.endedAt = performance.now();
          }}
          onTouchCancel={() => {
            touch.current.fingers = 0;
          }}
        >
          {children}
        </MenuContextTrigger>
        <MenuContent align="start" className="w-48">
          <EntryMenuItems
            entry={entry}
            download={download}
            showInfo={showInfo}
          />
        </MenuContent>
      </Menu>
      {dialog}
    </>
  );
}
