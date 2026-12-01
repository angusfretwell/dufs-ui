import { useEffect, useState, useSyncExternalStore } from "react";

import { dirUrl, toEntry } from "@/lib/dufs";
import type { Entry, IndexData } from "@/lib/dufs";

interface DirectoryState {
  data: IndexData;
  base: string;
  entries: Entry[];
  recent: Entry[] | null;
  pending: boolean;
}

interface Snapshot {
  data: IndexData;
  recent: IndexData | null;
  at: number;
}

declare global {
  interface Window {
    dufsRecent?: Promise<IndexData | null> | null;
  }
}

export function fetchRecent(base: string) {
  return fetch(`${base}?q=.&json`)
    .then((response) =>
      response.ok ? (response.json() as Promise<IndexData>) : null,
    )
    .catch(() => null);
}

function recentEntries(recent: IndexData | null, base: string) {
  if (!recent) return null;
  return recent.paths
    .filter((item) => !item.path_type.endsWith("Dir"))
    .map((item) => toEntry(item, base))
    .toSorted((a, b) => b.mtime - a.mtime);
}

function stateFor({ data, recent }: Snapshot): DirectoryState {
  const base = dirUrl(data);
  return {
    data,
    base,
    entries: data.paths.map((item) => toEntry(item, base)),
    recent: recentEntries(recent, base),
    pending: false,
  };
}

function pendingState(href: string): DirectoryState {
  const prefix = state.data.uri_prefix.replace(/\/?$/, "/");
  const path = href
    .slice(prefix.length)
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent)
    .join("/");
  return {
    data: { ...state.data, href: `/${path}`, paths: [] },
    base: href,
    entries: [],
    recent: null,
    pending: true,
  };
}

let state: DirectoryState;
const snapshots = new Map<string, Snapshot>();
const inflight = new Map<string, Promise<Snapshot>>();

export function initDirectory(data: IndexData, recent: IndexData | null) {
  const snapshot = { data, recent, at: Date.now() };
  state = stateFor(snapshot);
  if (recent) snapshots.set(state.base, snapshot);
}

export function receiveRecent(base: string, recent: IndexData | null) {
  if (state.base === base && state.recent === null) {
    snapshots.set(base, { data: state.data, recent, at: Date.now() });
    setState({ recent: recentEntries(recent, base) ?? [] });
  }
}

function load(href: string) {
  let pending = inflight.get(href);
  if (!pending) {
    pending = Promise.all([fetch(`${href}?json`), fetchRecent(href)])
      .then(async ([response, recent]) => {
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as IndexData;
        const snapshot = { data, recent, at: Date.now() };
        snapshots.set(href, snapshot);
        return snapshot;
      })
      .finally(() => inflight.delete(href));
    inflight.set(href, pending);
  }
  return pending;
}

function isFresh(href: string) {
  const snapshot = snapshots.get(href);
  return snapshot !== undefined && Date.now() - snapshot.at < 10_000;
}

export function prefetch(href: string) {
  if (!isFresh(href)) load(href).catch(() => {});
}

const listeners = new Set<() => void>();

function setState(next: Partial<DirectoryState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDirectory() {
  return useSyncExternalStore(subscribe, () => state);
}

export function openDir(href: string, push = true) {
  if (push) history.pushState(null, "", href);
  const snapshot = snapshots.get(href);
  setState(snapshot ? stateFor(snapshot) : pendingState(href));
  window.scrollTo(0, 0);
  if (snapshot && isFresh(href)) return;
  load(href).then(
    (next) => {
      if (state.base === href) setState(stateFor(next));
    },
    () => {
      if (state.base === href) location.reload();
    },
  );
}

window.addEventListener("popstate", () => {
  if (location.pathname !== state.base) openDir(location.pathname, false);
});

export function isPlainClick(event: React.MouseEvent) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function useSearch(query: string, base: string | null) {
  const [results, setResults] = useState<{
    query: string;
    entries: Entry[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const needle = base === null ? "" : query.trim();

  useEffect(() => {
    if (!needle || base === null) {
      setResults(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${base}?q=${encodeURIComponent(needle)}&json`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as IndexData;
        setResults({
          query: needle,
          entries: data.paths.map((item) => toEntry(item, base)),
        });
        setLoading(false);
      } catch {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 140);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [needle, base]);

  return {
    results: needle ? results : null,
    loading: needle ? loading : false,
  };
}
