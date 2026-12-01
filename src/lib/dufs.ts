export type PathType = "Dir" | "SymlinkDir" | "File" | "SymlinkFile";

export interface PathItem {
  path_type: PathType;
  name: string;
  mtime: number;
  size: number;
}

export interface IndexData {
  href: string;
  uri_prefix: string;
  kind: "Index" | "Edit" | "View";
  paths: PathItem[];
  allow_search: boolean;
  allow_archive: boolean;
  dir_exists: boolean;
}

export type FileKind =
  | "folder"
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "code"
  | "text"
  | "table"
  | "archive"
  | "other";

export interface Entry {
  key: string;
  name: string;
  parent: string;
  href: string;
  isDir: boolean;
  isSymlink: boolean;
  size: number;
  mtime: number;
  kind: FileKind;
  ext: string;
}

export const ROOT_LABEL = /^[\d.]+$|:/.test(location.hostname)
  ? "dufs"
  : location.hostname.split(".")[0];

const KIND_BY_EXT: Record<string, FileKind> = {
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  avif: "image",
  heic: "image",
  mp4: "video",
  mov: "video",
  webm: "video",
  m4v: "video",
  mp3: "audio",
  m4a: "audio",
  wav: "audio",
  ogg: "audio",
  pdf: "pdf",
  sh: "code",
  bash: "code",
  zsh: "code",
  c: "code",
  h: "code",
  cpp: "code",
  hpp: "code",
  go: "code",
  rs: "code",
  rb: "code",
  swift: "code",
  java: "code",
  kt: "code",
  php: "code",
  lua: "code",
  nix: "code",
  sql: "code",
  xml: "code",
  ini: "code",
  conf: "code",
  mjs: "code",
  cjs: "code",
  jsx: "code",
  jsonc: "code",
  diff: "code",
  patch: "code",
  py: "code",
  js: "code",
  ts: "code",
  tsx: "code",
  html: "code",
  htm: "code",
  css: "code",
  json: "code",
  toml: "code",
  yaml: "code",
  yml: "code",
  md: "text",
  markdown: "text",
  txt: "text",
  log: "text",
  csv: "table",
  tsv: "table",
  xlsx: "table",
  zip: "archive",
  tar: "archive",
  gz: "archive",
  tgz: "archive",
  dmg: "archive",
};

export function readIndexData(): IndexData {
  const raw = document.querySelector("#index-data")?.innerHTML.trim() ?? "";
  const bytes = Uint8Array.from(atob(raw), (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as IndexData;
}

export function dirUrl(data: IndexData) {
  const parts = data.href === "/" ? [] : data.href.split("/").filter(Boolean);
  const prefix = data.uri_prefix.endsWith("/")
    ? data.uri_prefix
    : `${data.uri_prefix}/`;
  return prefix + parts.map((part) => `${encodeURIComponent(part)}/`).join("");
}

export function extOf(name: string) {
  const base = name.slice(name.lastIndexOf("/") + 1);
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function toEntry(item: PathItem, base: string): Entry {
  const isDir = item.path_type.endsWith("Dir");
  const slash = item.name.lastIndexOf("/");
  const ext = isDir ? "" : extOf(item.name);
  return {
    key: item.name,
    name: item.name.slice(slash + 1),
    parent: slash === -1 ? "" : item.name.slice(0, slash),
    href:
      base +
      item.name.split("/").map(encodeURIComponent).join("/") +
      (isDir ? "/" : ""),
    isDir,
    isSymlink: item.path_type.startsWith("Symlink"),
    size: item.size,
    mtime: item.mtime,
    kind: isDir ? "folder" : (KIND_BY_EXT[ext] ?? "other"),
    ext,
  };
}

export function crumbs(data: IndexData) {
  const parts = data.href === "/" ? [] : data.href.split("/").filter(Boolean);
  const prefix = data.uri_prefix.endsWith("/")
    ? data.uri_prefix
    : `${data.uri_prefix}/`;
  return [
    { name: ROOT_LABEL, href: prefix },
    ...parts.map((name, index) => ({
      name,
      href:
        prefix +
        parts
          .slice(0, index + 1)
          .map((part) => `${encodeURIComponent(part)}/`)
          .join(""),
    })),
  ];
}

export function byName(a: Entry, b: Entry) {
  return a.name.localeCompare(b.name, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function formatSize(entry: Entry) {
  if (entry.isDir) {
    const count = entry.size >= 1000 ? "999+" : String(entry.size);
    return `${count} ${entry.size === 1 ? "item" : "items"}`;
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent =
    entry.size > 0
      ? Math.min(Math.floor(Math.log(entry.size) / Math.log(1024)), 4)
      : 0;
  const value = entry.size / 1024 ** exponent;
  return exponent === 0
    ? `${entry.size} B`
    : `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[exponent]}`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function age(mtime: number, now = Date.now()) {
  const elapsed = now - mtime;
  if (elapsed < MINUTE) return "now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h`;
  if (elapsed < 60 * DAY) return `${Math.round(elapsed / DAY)}d`;
  return new Date(mtime).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function fullDate(mtime: number) {
  return new Date(mtime).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function kindLabel(entry: Entry) {
  if (entry.isDir) return "Folder";
  return entry.ext ? entry.ext.toUpperCase() : "File";
}

export function matches(entry: Entry, needle: string) {
  const haystack = entry.name.toLowerCase();
  return needle
    .toLowerCase()
    .split(/\s+/u)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function relative(mtime: number, now = Date.now()) {
  const elapsed = now - mtime;
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} hr ago`;
  if (elapsed < 2 * DAY) return "yesterday";
  if (elapsed < 60 * DAY) return `${Math.round(elapsed / DAY)} days ago`;
  return `on ${new Date(mtime).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}
