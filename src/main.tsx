import "@fontsource-variable/inter";
import "@fontsource-variable/google-sans-code";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Gallery } from "@/features/gallery/gallery";
import { fetchRecent, initDirectory, receiveRecent } from "@/lib/directory";
import { preloadMediaSize } from "@/features/gallery/media-size";
import { dirUrl, readIndexData, toEntry } from "@/lib/dufs";
import { readParam } from "@/lib/url-state";

import "./index.css";

const RECENT_WAIT_MS = 400;
const MEDIA_WAIT_MS = 400;

const data = readIndexData();

if (data.kind === "Index") {
  const base = dirUrl(data);
  const pending = window.dufsRecent ?? fetchRecent(base);
  const recent = await Promise.race([
    pending,
    new Promise<null>((resolve) => setTimeout(resolve, RECENT_WAIT_MS, null)),
  ]);
  // Measure a linked image or video first, so its preview opens at the right size.
  const linked = readParam("preview");
  const item = [...data.paths, ...(recent?.paths ?? [])].find(
    ({ name }) => name === linked,
  );
  if (item) {
    await Promise.race([
      preloadMediaSize(toEntry(item, base)),
      new Promise((resolve) => setTimeout(resolve, MEDIA_WAIT_MS)),
    ]);
  }
  initDirectory(data, recent);
  if (recent === null) {
    void pending.then((late) => receiveRecent(base, late));
  }

  const scheme = matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", () => {
    document.documentElement.classList.toggle("dark", scheme.matches);
  });

  createRoot(document.querySelector("#root")!).render(
    <StrictMode>
      <Gallery />
    </StrictMode>,
  );
} else {
  location.replace(location.pathname);
}
