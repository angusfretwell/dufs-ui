import { isValidElement } from "react";
import type { ReactNode } from "react";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { HighlightedCode } from "./code";

function resolve(url: string, base: string) {
  return url.startsWith("#")
    ? url
    : new URL(url, new URL(base, location.href)).href;
}

function components(base: string, still: boolean): Components {
  return {
    a: ({ node: _node, href, ...props }) =>
      still ? (
        <span className="typeset-link">{props.children}</span>
      ) : href?.startsWith("#") ? (
        <a href={href} {...props} />
      ) : (
        <a
          href={href && resolve(href, base)}
          target="_blank"
          rel="noopener noreferrer"
          {...props}
        />
      ),
    img: ({ node: _node, src, alt, ...props }) => (
      <img
        src={typeof src === "string" ? resolve(src, base) : undefined}
        alt={alt ?? ""}
        loading="lazy"
        {...props}
      />
    ),
    table: ({ node: _node, ...props }) => (
      <div className="typeset-scroll">
        <table {...props} />
      </div>
    ),
    pre: ({ children }) => {
      const code = isValidElement<{ className?: string; children?: ReactNode }>(
        children,
      )
        ? children.props
        : null;
      const language = /language-(\S+)/.exec(code?.className ?? "")?.[1] ?? "";
      const text = String(code?.children ?? "").replace(/\n$/, "");
      return (
        <pre>
          <code>
            <HighlightedCode code={text} language={language} />
          </code>
        </pre>
      );
    },
  };
}

/** `still` is for thumbnails: it draws links as plain text, so it can sit inside a link. */
export function MarkdownPreview({
  source,
  base,
  still = false,
}: {
  source: string;
  base: string;
  still?: boolean;
}) {
  return (
    <div className="typeset mx-auto max-w-3xl [--typeset-flow:1em] [--typeset-leading:1.6] [--typeset-size:var(--text-sm)]">
      <Markdown
        remarkPlugins={[remarkGfm]}
        // Footnote ids, kept apart from the ones in a full preview of the same file.
        remarkRehypeOptions={still ? { clobberPrefix: "still-" } : undefined}
        components={components(base, still)}
      >
        {source}
      </Markdown>
    </div>
  );
}
