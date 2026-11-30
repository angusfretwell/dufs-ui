import { FileDirectoryIcon, SearchIcon, XIcon } from "@primer/octicons-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { useDirectory, useSearch } from "@/lib/directory";
import { ROOT_LABEL, byName, byNewest, crumbs, matches } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";

import {
  Card,
  CardSkeleton,
  FILE_GRID,
  FOLDER_GRID,
  FolderTile,
  FolderTileSkeleton,
  Heading,
  HeadingSkeleton,
} from "./parts";
import { Preview } from "./preview";
import type { PreviewState } from "./preview";
import { RecentShelf } from "./recent-shelf";
import { Breadcrumbs } from "./shared";

export function Gallery() {
  const { data, base, entries, recent, pending } = useDirectory();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"newest" | "name">("newest");
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { results, loading: searching } = useSearch(query, base);
  const trail = crumbs(data);
  const name = trail.at(-1)!.name;
  const title = trail.length > 1 ? `${name} · ${ROOT_LABEL}` : ROOT_LABEL;

  useEffect(() => {
    setQuery("");
    setPreview(null);
  }, [base]);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.target instanceof HTMLInputElement ||
        event.metaKey ||
        event.ctrlKey
      )
        return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const { folders, files, nestedFolders, nestedFiles } = useMemo(() => {
    const compare = order === "newest" ? byNewest : byName;
    const visible = query.trim()
      ? entries.filter((entry) => matches(entry, query))
      : entries;
    const nested = (results?.entries ?? []).filter((entry) => entry.parent);
    return {
      folders: visible.filter((entry) => entry.isDir).toSorted(byName),
      files: visible.filter((entry) => !entry.isDir).toSorted(compare),
      nestedFolders: nested.filter((entry) => entry.isDir).toSorted(byName),
      nestedFiles: nested.filter((entry) => !entry.isDir).toSorted(compare),
    };
  }, [entries, query, results, order]);

  const open = (list: Entry[], index: number) => setPreview({ list, index });
  const searchingNested =
    query.trim() !== "" &&
    (searching || nestedFolders.length + nestedFiles.length > 0);
  const empty = folders.length + files.length === 0 && !searchingNested;
  const showRecent =
    !query.trim() &&
    recent !== null &&
    recent.length > 0 &&
    (folders.length > 0 || recent.length > files.length);

  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="bg-background sticky top-0 z-20 flex h-[calc(--spacing(12.5)+env(safe-area-inset-top))] items-center gap-3 border-b px-[max(var(--header-x),env(safe-area-inset-left),env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] [--header-x:--spacing(2)] md:[--header-x:--spacing(4)]">
        <Breadcrumbs data={data} className="flex-1" />
        <SegmentedControl
          size="sm"
          className="max-md:hidden"
          aria-label="Sort files"
        >
          <SegmentedControlItem
            data-pressed={order === "newest" || undefined}
            aria-pressed={order === "newest"}
            onClick={() => setOrder("newest")}
          >
            Newest
          </SegmentedControlItem>
          <SegmentedControlItem
            data-pressed={order === "name" || undefined}
            aria-pressed={order === "name"}
            onClick={() => setOrder("name")}
          >
            Name
          </SegmentedControlItem>
        </SegmentedControl>
        <InputGroup className="w-44 shrink md:w-64">
          <InputGroupInput
            ref={searchRef}
            type="search"
            placeholder="Search"
            aria-label="Search files"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") {
                event.preventDefault();
                if (query) setQuery("");
                else event.currentTarget.blur();
              }
            }}
          />
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupAddon align="inline-end">
            {query ? (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setQuery("")}
              >
                <XIcon aria-hidden />
              </Button>
            ) : (
              <Kbd className="pointer-coarse:hidden">/</Kbd>
            )}
          </InputGroupAddon>
        </InputGroup>
      </header>

      <main className="mx-auto max-w-7xl px-(--gutter) pt-5 pb-[calc(--spacing(28)+env(safe-area-inset-bottom))] [--gutter:max(--spacing(3),env(safe-area-inset-left),env(safe-area-inset-right))] md:[--gutter:max(--spacing(6),env(safe-area-inset-left),env(safe-area-inset-right))]">
        {pending ? (
          <div className="flex flex-col gap-8" aria-busy>
            <section>
              <HeadingSkeleton />
              <div className={FOLDER_GRID}>
                {Array.from({ length: 4 }, (_, index) => (
                  <FolderTileSkeleton key={index} />
                ))}
              </div>
            </section>
            <section>
              <HeadingSkeleton />
              <div className={FILE_GRID}>
                {Array.from({ length: 8 }, (_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            </section>
          </div>
        ) : empty ? (
          <Empty className="py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {query ? <SearchIcon /> : <FileDirectoryIcon />}
              </EmptyMedia>
              <EmptyTitle>
                {query
                  ? `No results for “${query.trim()}”`
                  : "This folder is empty"}
              </EmptyTitle>
            </EmptyHeader>
            {query && (
              <EmptyContent>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setQuery("")}
                >
                  Clear search
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <div className="flex flex-col gap-8">
            {showRecent && <RecentShelf recent={recent} open={open} />}
            {folders.length > 0 && (
              <section>
                <Heading count={folders.length}>Folders</Heading>
                <div className={FOLDER_GRID}>
                  {folders.map((entry) => (
                    <FolderTile key={entry.key} entry={entry} />
                  ))}
                </div>
              </section>
            )}
            {files.length > 0 && (
              <section>
                <Heading count={files.length}>
                  {query.trim() ? "Files" : "In this folder"}
                </Heading>
                <div className={FILE_GRID}>
                  {files.map((entry, index) => (
                    <Card
                      key={entry.key}
                      entry={entry}
                      onOpen={() => open([...files, ...nestedFiles], index)}
                    />
                  ))}
                </div>
              </section>
            )}
            {searchingNested && (
              <section>
                <Heading
                  count={
                    results
                      ? nestedFolders.length + nestedFiles.length
                      : undefined
                  }
                >
                  In subfolders
                </Heading>
                <div className="flex flex-col gap-5">
                  {nestedFolders.length > 0 && (
                    <div className={FOLDER_GRID}>
                      {nestedFolders.map((entry) => (
                        <FolderTile key={entry.key} entry={entry} />
                      ))}
                    </div>
                  )}
                  <div className={FILE_GRID}>
                    {!results &&
                      Array.from({ length: 4 }, (_, index) => (
                        <CardSkeleton key={index} />
                      ))}
                    {nestedFiles.map((entry, index) => (
                      <Card
                        key={entry.key}
                        entry={entry}
                        onOpen={() =>
                          open([...files, ...nestedFiles], files.length + index)
                        }
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <Preview state={preview} onChange={setPreview} />
    </div>
  );
}
