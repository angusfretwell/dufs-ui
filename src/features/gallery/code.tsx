import { Fragment, useEffect, useState } from "react";
import type { ThemedToken } from "shiki/core";

import { highlight } from "@/lib/highlight";

export function useFileText(href: string) {
  const [text, setText] = useState<{ href: string; body: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(href, { signal: controller.signal })
      .then((response) => response.text())
      .then((body) => setText({ href, body }))
      .catch(() => {});
    return () => controller.abort();
  }, [href]);
  return text?.href === href ? text.body : null;
}

export function HighlightedCode({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  const [result, setResult] = useState<{
    code: string;
    tokens: ThemedToken[][] | null;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    highlight(code, language)
      .then((tokens) => {
        if (!cancelled) setResult({ code, tokens });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, language]);
  const tokens = result?.code === code ? result.tokens : null;
  if (!tokens) return code;
  return tokens.map((line, lineIndex) => (
    <Fragment key={lineIndex}>
      {lineIndex > 0 && "\n"}
      {line.map((token, index) => (
        <span
          key={index}
          style={token.htmlStyle}
          className="text-(--shiki-light) dark:text-(--shiki-dark)"
        >
          {token.content}
        </span>
      ))}
    </Fragment>
  ));
}
