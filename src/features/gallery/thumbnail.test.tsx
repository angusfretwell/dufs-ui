import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { initDirectory } from "@/lib/directory";
import { toEntry } from "@/lib/dufs";
import type { IndexData } from "@/lib/dufs";

import { Card } from "./parts";
import { MAX_TEXT_BYTES } from "./shared";
import { markdownStart } from "./thumbnail";

const data: IndexData = {
  href: "/",
  uri_prefix: "/",
  kind: "Index",
  paths: [],
  allow_search: true,
  allow_archive: true,
  dir_exists: true,
};

const MARKDOWN = `# Notes

A [link](https://example.com), a [reference][ref] and a note[^1].

[ref]: https://example.com
[^1]: The note.
`;

let observers: { target: Element; report: (near: boolean) => void }[];

beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        const report = (isIntersecting: boolean) =>
          this.callback(
            [{ isIntersecting, target } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
        observers.push({ target, report });
      }
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(MARKDOWN)),
  );
  initDirectory(data, null);
});

function renderCard(name: string, size = 100) {
  const entry = toEntry({ path_type: "File", name, mtime: 0, size }, "/");
  render(<Card entry={entry} onOpen={() => {}} />);
  return screen.getByRole("link", { name: RegExp(name) });
}

const scroll = (near: boolean) =>
  act(() => observers.forEach(({ report }) => report(near)));

test("an HTML page is loaded only while its card is near the screen", () => {
  const card = renderCard("page.html");
  expect(card.querySelector("iframe")).toBeNull();
  expect(card.querySelector("svg")).not.toBeNull();

  scroll(true);
  const frame = card.querySelector("iframe")!;
  expect(frame.getAttribute("src")).toBe("/page.html");
  expect(card.querySelector("svg")).not.toBeNull();
  fireEvent.load(frame);
  expect(card.querySelector("svg")).toBeNull();

  scroll(false);
  expect(card.querySelector("iframe")).toBeNull();
  expect(card.querySelector("svg")).not.toBeNull();
});

test("an HTML page is sandboxed away from the share and can't be focused", () => {
  const card = renderCard("page.html");
  scroll(true);
  const frame = card.querySelector("iframe")!;
  expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
  expect(frame.closest("[inert]")).not.toBeNull();
});

test("a Markdown file is rendered without links of its own", async () => {
  const card = renderCard("notes.md");
  expect(fetch).not.toHaveBeenCalled();

  scroll(true);
  await waitFor(() => expect(card.querySelector("h1")).not.toBeNull());
  expect(card.querySelector("h1")!.textContent).toBe("Notes");
  expect(card.querySelector("svg")).toBeNull();
  expect(card.querySelector("a")).toBeNull();
  expect(card.querySelector("h1")!.closest("[inert]")).not.toBeNull();
  expect(card.querySelector("[id^=user-content-]")).toBeNull();
});

test.each([
  ["notes.md", MAX_TEXT_BYTES + 1],
  ["notes.md", 0],
  ["page.html", 0],
  ["data.json", 100],
])("%s of %d bytes keeps its icon", (name, size) => {
  const card = renderCard(name, size);
  expect(observers).toEqual([]);
  expect(card.querySelector("svg")).not.toBeNull();
});

test("a long Markdown file is cut short but keeps its link definitions", () => {
  const start = "See [the docs][docs].\n\n";
  const source = `${start}${"words\n\n".repeat(50_000)}[docs]: https://example.com\n`;
  const cut = markdownStart(source);
  expect(cut.length).toBeLessThan(10_000);
  expect(cut.startsWith(start)).toBe(true);
  expect(cut.endsWith("[docs]: https://example.com")).toBe(true);
  expect(markdownStart(MARKDOWN)).toBe(MARKDOWN);
});
