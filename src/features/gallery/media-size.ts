import type { Entry } from "@/lib/dufs";

export interface MediaSize {
  width: number;
  height: number;
}

const VECTOR_SIZE = 800;
const sizes = new Map<string, MediaSize>();

export const mediaSize = (entry: Entry) => sizes.get(entry.href);

export function rememberMediaSize(
  entry: Entry,
  media: HTMLImageElement | HTMLVideoElement,
) {
  const [width, height] =
    media instanceof HTMLVideoElement
      ? [media.videoWidth, media.videoHeight]
      : [media.naturalWidth, media.naturalHeight];
  if (!width || !height) return;
  const scale =
    entry.ext === "svg" ? VECTOR_SIZE / Math.max(width, height) : 1;
  sizes.set(entry.href, { width: width * scale, height: height * scale });
}

export function preloadMediaSize(entry: Entry) {
  return new Promise<void>((resolve) => {
    const isVideo = entry.kind === "video";
    if ((entry.kind !== "image" && !isVideo) || sizes.has(entry.href)) {
      resolve();
      return;
    }
    const media = document.createElement(isVideo ? "video" : "img");
    media.addEventListener(isVideo ? "loadedmetadata" : "load", () => {
      rememberMediaSize(entry, media);
      resolve();
    });
    media.addEventListener("error", () => resolve());
    media.src = entry.href;
  });
}
