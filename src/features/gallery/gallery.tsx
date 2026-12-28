import {
  FolderIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/16/solid";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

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
import { useDirectory, useSearch } from "@/lib/directory";
import { ROOT_LABEL, byName, crumbs, matches } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";
import { readParam, writeParams } from "@/lib/url-state";
import { cn } from "@/lib/utils";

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
import { RecentShelf, SHELF_SIZE } from "./recent-shelf";
import { Breadcrumbs } from "./shared";
import { SORTS, SortMenu } from "./sort-menu";
import type { Sort } from "./sort-menu";

function ResultsSection({
  title,
  loaded,
  folders,
  files,
  onOpen,
}: {
  title: string;
  loaded: boolean;
  folders: Entry[];
  files: Entry[];
  onOpen: (index: number) => void;
}) {
  return (
    <section>
      <Heading count={loaded ? folders.length + files.length : undefined}>
        {title}
      </Heading>
      <div className="flex flex-col gap-5">
        {folders.length > 0 && (
          <div className={FOLDER_GRID}>
            {folders.map((entry) => (
              <FolderTile key={entry.key} entry={entry} />
            ))}
          </div>
        )}
        <div className={FILE_GRID}>
          {!loaded &&
            Array.from({ length: 4 }, (_, index) => (
              <CardSkeleton key={index} />
            ))}
          {files.map((entry, index) => (
            <Card key={entry.key} entry={entry} onOpen={() => onOpen(index)} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Gallery() {
  const { data, base, entries, recent, pending } = useDirectory();
  const [query, setQuery] = useState(() => readParam("search") ?? "");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sort, setSort] = useState<Sort>(SORTS[0]);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const landing = useRef(true);
  const [pendingPreview, setPendingPreview] = useState(() =>
    readParam("preview"),
  );
  const lastBase = useRef(base);
  const searchRef = useRef<HTMLInputElement>(null);
  const { results, loading: searching } = useSearch(query, base);
  const trail = crumbs(data);
  const root = trail[0].href;
  const { results: rootResults, loading: searchingElsewhere } = useSearch(
    query,
    base === root ? null : root,
  );
  const name = trail.at(-1)!.name;
  const title = trail.length > 1 ? `${name} · ${ROOT_LABEL}` : ROOT_LABEL;

  useEffect(() => {
    if (lastBase.current === base) return;
    lastBase.current = base;
    setQuery("");
    setPreview(null);
    setPendingPreview(null);
  }, [base]);

  useEffect(() => {
    writeParams({ search: query || null });
  }, [query]);

  useEffect(() => {
    function onPopState() {
      setQuery(readParam("search") ?? "");
      const key = readParam("preview");
      if (key) setPendingPreview(key);
      else setPreview(null);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.title = title;
  }, [title]);

  function openSearch() {
    flushSync(() => setSearchOpen(true));
    searchRef.current?.focus();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      const find =
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "f";
      const slash =
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !(event.target instanceof HTMLInputElement);
      if (!find && !slash) return;
      event.preventDefault();
      openSearch();
      if (find) searchRef.current?.select();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const { folders, files, nested, elsewhere } = useMemo(() => {
    const { compare } = sort;
    const visible = query.trim()
      ? entries.filter((entry) => matches(entry, query))
      : entries;
    const split = (list: Entry[]) => ({
      folders: list.filter((entry) => entry.isDir).toSorted(byName),
      files: list.filter((entry) => !entry.isDir).toSorted(compare),
    });
    return {
      folders: visible.filter((entry) => entry.isDir).toSorted(byName),
      files: visible.filter((entry) => !entry.isDir).toSorted(compare),
      nested: split((results?.entries ?? []).filter((entry) => entry.parent)),
      elsewhere: split(
        (rootResults?.entries ?? []).filter(
          (entry) => !entry.href.startsWith(base),
        ),
      ),
    };
  }, [entries, query, results, rootResults, base, sort]);
  const resultFiles = [...files, ...nested.files, ...elsewhere.files];

  function open(list: Entry[], index: number) {
    setPreview({ list, index });
    writeParams({ preview: list[index].key }, "push", { preview: true });
  }

  function changePreview(next: PreviewState | null) {
    if (next) {
      setPreview(next);
      writeParams({ preview: next.list[next.index].key });
    } else if ((history.state as { preview?: boolean } | null)?.preview) {
      history.back();
    } else {
      setPreview(null);
      writeParams({ preview: null, raw: null });
    }
  }

  useLayoutEffect(() => {
    if (!pendingPreview) {
      landing.current = false;
      return;
    }
    const candidates = [
      resultFiles,
      (recent ?? []).slice(0, SHELF_SIZE),
      recent ?? [],
    ];
    for (const list of candidates) {
      const index = list.findIndex((entry) => entry.key === pendingPreview);
      if (index !== -1) {
        setPreview({ list, index, instant: landing.current });
        setPendingPreview(null);
        return;
      }
    }
    if (recent !== null && !searching && !searchingElsewhere && !pending) {
      setPendingPreview(null);
      writeParams({ preview: null, raw: null });
    }
  }, [
    pendingPreview,
    resultFiles,
    recent,
    searching,
    searchingElsewhere,
    pending,
  ]);
  const searchVisible = searchOpen || query !== "";
  const searchingNested =
    query.trim() !== "" &&
    (searching || nested.folders.length + nested.files.length > 0);
  const searchingOther =
    query.trim() !== "" &&
    base !== root &&
    (searchingElsewhere ||
      elsewhere.folders.length + elsewhere.files.length > 0);
  const empty =
    folders.length + files.length === 0 && !searchingNested && !searchingOther;
  const showRecent =
    !query.trim() &&
    recent !== null &&
    recent.length > 0 &&
    (folders.length > 0 || recent.length > files.length);

  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="bg-background sticky top-0 z-20 flex h-[calc(--spacing(12.5)+env(safe-area-inset-top))] items-center gap-3 border-b px-[max(var(--header-x),env(safe-area-inset-left),env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] [--header-x:--spacing(2)] md:[--header-x:--spacing(4)]">
        <Breadcrumbs
          data={data}
          className={cn("flex-1", searchVisible && "max-md:hidden")}
        />
        {!searchVisible && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            aria-label="Search files"
            onClick={openSearch}
          >
            <MagnifyingGlassIcon />
          </Button>
        )}
        <InputGroup
          className={cn(
            "shrink md:w-64",
            searchVisible ? "max-md:flex-1" : "max-md:hidden",
          )}
        >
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
            onValueChange={setQuery}
            onBlur={() => setSearchOpen(false)}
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
            <MagnifyingGlassIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupAddon align="inline-end">
            {searchVisible ? (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
              >
                <XMarkIcon aria-hidden />
              </Button>
            ) : (
              <Kbd className="pointer-coarse:hidden">/</Kbd>
            )}
          </InputGroupAddon>
        </InputGroup>
      </header>

      <main className="px-(--gutter) pt-5 pb-[calc(--spacing(28)+env(safe-area-inset-bottom))] [--gutter:max(--spacing(3),env(safe-area-inset-left),env(safe-area-inset-right))] md:[--gutter:max(--spacing(6),env(safe-area-inset-left),env(safe-area-inset-right))]">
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
                {query ? <MagnifyingGlassIcon /> : <FolderIcon />}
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
                <Heading
                  count={files.length}
                  end={<SortMenu sort={sort} onChange={setSort} />}
                >
                  {query.trim() ? "Files" : "In this folder"}
                </Heading>
                <div className={FILE_GRID}>
                  {files.map((entry, index) => (
                    <Card
                      key={entry.key}
                      entry={entry}
                      onOpen={() => open(resultFiles, index)}
                    />
                  ))}
                </div>
              </section>
            )}
            {searchingNested && (
              <ResultsSection
                title="In subfolders"
                loaded={results !== null}
                {...nested}
                onOpen={(index) => open(resultFiles, files.length + index)}
              />
            )}
            {searchingOther && (
              <ResultsSection
                title="In other folders"
                loaded={rootResults !== null}
                {...elsewhere}
                onOpen={(index) =>
                  open(resultFiles, files.length + nested.files.length + index)
                }
              />
            )}
          </div>
        )}
      </main>

      <Preview state={preview} onChange={changePreview} />
    </div>
  );
}
