export function readParam(name: string) {
  return new URLSearchParams(location.search).get(name);
}

export function writeParams(
  changes: Record<string, string | null>,
  mode: "push" | "replace" = "replace",
  state: unknown = history.state,
) {
  const url = new URL(location.href);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (url.href === location.href && mode === "replace") return;
  if (mode === "push") history.pushState(state, "", url);
  else history.replaceState(state, "", url);
}
