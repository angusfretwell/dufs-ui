import "@fontsource-variable/inter";
import "@fontsource-variable/google-sans-code";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Gallery } from "@/features/gallery/gallery";
import { fetchRecent, initDirectory, receiveRecent } from "@/lib/directory";
import { dirUrl, readIndexData } from "@/lib/dufs";

import "./index.css";

const RECENT_WAIT_MS = 400;

const data = readIndexData();

if (data.kind === "Index") {
  const base = dirUrl(data);
  const pending = window.dufsRecent ?? fetchRecent(base);
  const recent = await Promise.race([
    pending,
    new Promise<null>((resolve) => setTimeout(resolve, RECENT_WAIT_MS, null)),
  ]);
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
      <TooltipProvider delay={400}>
        <Gallery />
      </TooltipProvider>
    </StrictMode>,
  );
} else {
  location.replace(location.pathname);
}
