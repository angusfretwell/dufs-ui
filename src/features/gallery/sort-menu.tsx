import { ChevronDownIcon } from "@heroicons/react/16/solid";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { byName } from "@/lib/dufs";
import type { Entry } from "@/lib/dufs";

export const SORTS = [
  {
    key: "newest",
    label: "Newest",
    compare: (a: Entry, b: Entry) => b.mtime - a.mtime,
  },
  {
    key: "oldest",
    label: "Oldest",
    compare: (a: Entry, b: Entry) => a.mtime - b.mtime,
  },
  { key: "name", label: "Name A–Z", compare: byName },
  {
    key: "name-desc",
    label: "Name Z–A",
    compare: (a: Entry, b: Entry) => byName(b, a),
  },
  {
    key: "largest",
    label: "Largest",
    compare: (a: Entry, b: Entry) => b.size - a.size,
  },
  {
    key: "smallest",
    label: "Smallest",
    compare: (a: Entry, b: Entry) => a.size - b.size,
  },
] as const;

export type Sort = (typeof SORTS)[number];

export function SortMenu({
  sort,
  onChange,
}: {
  sort: Sort;
  onChange: (sort: Sort) => void;
}) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            aria-label={`Sort files: ${sort.label}`}
            className="text-muted-foreground -me-1.5"
          />
        }
      >
        {sort.label}
        <ChevronDownIcon aria-hidden />
      </MenuTrigger>
      <MenuContent align="end" className="w-40">
        <MenuRadioGroup
          value={sort.key}
          onValueChange={(key) =>
            onChange(SORTS.find((item) => item.key === key)!)
          }
        >
          {SORTS.map((item, index) => (
            <Fragment key={item.key}>
              {index > 0 && index % 2 === 0 && <MenuSeparator />}
              <MenuRadioItem value={item.key} closeOnSelect>
                {item.label}
              </MenuRadioItem>
            </Fragment>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}
