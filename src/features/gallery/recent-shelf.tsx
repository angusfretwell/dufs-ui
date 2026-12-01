import { ChevronLeftIcon, ChevronRightIcon } from "@primer/octicons-react";
import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { relative } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";

import { Card, Heading } from "./parts";

export const SHELF_SIZE = 12;

export function RecentShelf({
  recent,
  open,
}: {
  recent: Entry[];
  open: (list: Entry[], index: number) => void;
}) {
  const items = recent.slice(0, SHELF_SIZE);
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const reducedMotion = useReducedMotion();

  function update() {
    const element = scroller.current;
    if (!element) return;
    const next = {
      start: element.scrollLeft <= 1,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
    };
    setEdges((previous) =>
      previous.start === next.start && previous.end === next.end
        ? previous
        : next,
    );
  }

  useLayoutEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items.length]);

  function page(direction: number) {
    const element = scroller.current;
    element?.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <section>
      <Heading
        count={items.length}
        end={
          !(edges.start && edges.end) && (
            <span className="flex gap-1 pointer-coarse:hidden">
              <Button
                variant="outline"
                size="icon-xs"
                aria-label="Scroll back"
                disabled={edges.start}
                onClick={() => page(-1)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon-xs"
                aria-label="Scroll forward"
                disabled={edges.end}
                onClick={() => page(1)}
              >
                <ChevronRightIcon />
              </Button>
            </span>
          )
        }
      >
        Recent
      </Heading>
      <div
        ref={scroller}
        onScroll={update}
        className="-mx-(--gutter) -mt-1 flex snap-x snap-mandatory scroll-px-(--gutter) gap-3 overflow-x-auto overscroll-x-contain px-(--gutter) pt-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((entry, index) => (
          <Card
            key={entry.key}
            entry={entry}
            onOpen={() => open(items, index)}
            className="w-56 shrink-0 snap-start sm:w-72"
            mediaClassName="aspect-[16/10]"
            meta={`${entry.parent || "This folder"} · ${relative(entry.mtime)}`}
          />
        ))}
      </div>
    </section>
  );
}
