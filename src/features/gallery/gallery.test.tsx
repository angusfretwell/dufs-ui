import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { beforeEach, expect, test, vi } from "vitest";

import { initDirectory } from "@/lib/directory";
import type { IndexData } from "@/lib/dufs";

import { Gallery } from "./gallery";

const file = (name: string, mtime: number, size: number) => ({
  path_type: "File" as const,
  name,
  mtime,
  size,
});

const data: IndexData = {
  href: "/",
  uri_prefix: "/",
  kind: "Index",
  paths: [
    file("notes.md", 3000, 10),
    file("blob.bin", 2000, 30),
    file("archive.bin", 1000, 20),
  ],
  allow_search: true,
  allow_archive: true,
  dir_exists: true,
};

const agent = createAgent();

beforeEach(() => {
  history.replaceState(null, "", "/");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.includes("json")
        ? Response.json({ ...data, paths: [] })
        : new Response("# Notes"),
    ),
  );
  initDirectory(data, { ...data, paths: [] });
  render(<Gallery />);
});

const card = (name: string) => screen.getByRole("link", { name: RegExp(name) });
const names = () =>
  screen
    .getAllByRole("link", { name: /\.(md|bin)/ })
    .map((link) => /[\w-]+\.(md|bin)/.exec(link.textContent)![0]);

async function openPreview(name: string) {
  await userEvent.click(card(name));
  return screen.findByRole("dialog", { name });
}

test("the sort menu orders the files and returns focus", async () => {
  expect(names()).toEqual(["notes.md", "blob.bin", "archive.bin"]);
  await userEvent.click(screen.getByRole("button", { name: /Sort files/ }));
  expect(screen.getByRole("menuitemradio", { name: "Newest" })).toHaveProperty(
    "ariaChecked",
    "true",
  );

  await userEvent.click(screen.getByRole("menuitemradio", { name: "Largest" }));

  expect(names()).toEqual(["blob.bin", "archive.bin", "notes.md"]);
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Sort files: Largest" }),
  );
});

test("a file's context menu copies its link and links to the file", async () => {
  const user = userEvent.setup();
  await user.pointer({ keys: "[MouseRight]", target: card("blob.bin") });

  const menu = await screen.findByRole("menu");
  for (const name of ["Open in new tab", "Download"]) {
    expect(
      within(menu).getByRole("menuitem", { name }).getAttribute("href"),
    ).toBe("/blob.bin");
  }
  await user.click(within(menu).getByRole("menuitem", { name: "Copy link" }));

  expect(await navigator.clipboard.readText()).toBe(
    `${location.origin}/blob.bin`,
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("arrow keys step through previews and Escape returns to the file", async () => {
  await openPreview("blob.bin");
  await userEvent.keyboard("{ArrowRight}");
  await screen.findByRole("dialog", { name: "archive.bin" });
  await userEvent.keyboard("{ArrowLeft}");
  await screen.findByRole("dialog", { name: "blob.bin" });

  await userEvent.keyboard("{Escape}");

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(card("blob.bin"));
});

test("the preview's icon buttons are named by their tooltips", async () => {
  const dialog = await openPreview("blob.bin");
  await within(dialog).findByRole("button", { name: "Copy link" });
  await within(dialog).findByRole("link", { name: "Open in new tab" });
});

test("clicking Raw keeps the arrow keys on the files", async () => {
  const dialog = await openPreview("notes.md");
  await userEvent.click(
    await within(dialog).findByRole("radio", { name: "Raw" }),
  );
  expect(location.search).toContain("raw=1");

  await userEvent.keyboard("{ArrowRight}");

  await screen.findByRole("dialog", { name: "blob.bin" });
});

test("arrow keys on the focused view switch change the view, not the file", async () => {
  const dialog = await openPreview("notes.md");
  const page = await within(dialog).findByRole("radio", { name: "Preview" });
  page.focus();

  await userEvent.keyboard("{ArrowRight}");

  expect(location.search).toContain("raw=1");
  expect(screen.getByRole("dialog", { name: "notes.md" })).toBeTruthy();
});

test("an agent can find search and sort by name, and search", async () => {
  const labels = agent.snapshot().map((entry) => entry.label);
  expect(labels).toContain("Search files");
  expect(labels).toContain("Sort files: Newest");

  const result = await agent.act({
    steps: [{ ref: "Search files", action: "setValue", args: ["blob"] }],
  });

  expect(result.ok, result.error?.message).toBe(true);
  await waitFor(() => expect(names()).toEqual(["blob.bin"]));
});
