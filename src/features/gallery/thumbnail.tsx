import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { Entry } from "@/lib/dufs";
import { cn } from "@/lib/utils";

import { useFileText } from "./code";
import { MarkdownPreview, hasMarkdownPreview, isHtml } from "./shared";

// Three times the tile and scaled back to fit, so the page lays out at a sensible width.
const PAGE =
  "pointer-events-none absolute start-0 top-0 size-[300%] origin-top-left scale-[0.3334] transition-opacity duration-200 ease-snappy";

const MAX_THUMBNAIL_CHARS = 8_000;
const DEFINITION = /^ {0,3}\[[^\]\n]+\]:.*$/gm;

/** The part of a Markdown file a thumbnail can show, with the link definitions it may use. */
export function markdownStart(source: string) {
  const end = source.indexOf("\n", MAX_THUMBNAIL_CHARS);
  if (end === -1) return source;
  const definitions = source.slice(end).match(DEFINITION) ?? [];
  return [source.slice(0, end), ...definitions].join("\n\n");
}

function useNearScreen() {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setNear(entries.at(-1)!.isIntersecting),
      // Only scrollMargin reaches the recent shelf, which scrolls by itself. It stays
      // sideways because Chromium would add it to rootMargin for the page.
      {
        rootMargin: "50%",
        scrollMargin: "0px 50%",
      } as IntersectionObserverInit,
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, near };
}

function HtmlPage({ entry, icon }: { entry: Entry; icon: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && icon}
      <iframe
        src={entry.href}
        title=""
        loading="lazy"
        sandbox="allow-scripts"
        scrolling="no"
        tabIndex={-1}
        onLoad={() => setLoaded(true)}
        className={cn(PAGE, "bg-[Canvas]", !loaded && "opacity-0")}
      />
    </>
  );
}

function MarkdownPage({ entry, icon }: { entry: Entry; icon: ReactNode }) {
  const text = useFileText(entry.href);
  if (text === null) return icon;
  return (
    <Suspense fallback={icon}>
      <div
        className={cn(
          PAGE,
          "bg-popover overflow-hidden p-6 starting:opacity-0 [&_*]:[scrollbar-width:none]",
        )}
      >
        <MarkdownPreview source={markdownStart(text)} base={entry.href} still />
      </div>
    </Suspense>
  );
}

export const hasPageThumbnail = (entry: Entry) =>
  entry.size > 0 && (isHtml(entry) || hasMarkdownPreview(entry));

/** A live page is costly, so it exists only while its tile is near the screen. */
export function PageThumbnail({
  entry,
  icon,
}: {
  entry: Entry;
  icon: ReactNode;
}) {
  const { ref, near } = useNearScreen();
  const Page = isHtml(entry) ? HtmlPage : MarkdownPage;
  return (
    <span ref={ref} inert aria-hidden className="absolute inset-0">
      {near ? <Page entry={entry} icon={icon} /> : icon}
    </span>
  );
}
