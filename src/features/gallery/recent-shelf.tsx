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

  return (
    <section>
      <Heading count={items.length}>Recent</Heading>
      <div className="-mx-(--gutter) -mt-1 flex snap-x snap-mandatory scroll-px-(--gutter) gap-3 overflow-x-auto overscroll-x-contain px-(--gutter) pt-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
