"use client";

// Lightweight code editor without dependencies: a transparent textarea over a
// highlighted <pre> (keywords, strings, comments), plus line numbers. Tab = 1 tab.

import { useMemo, useRef } from "react";

const KEYWORDS = new Set(
  "package import func return type struct interface var const if else for range map nil true false switch case default break continue defer go chan".split(" "),
);
const BUILTINS = new Set("string int int64 bool any error byte rune realm cross len append make new panic".split(" "));

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Simple per-token highlighting; enough for short realm code. */
export function highlight(code: string): string {
  const re = /(\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|`[^`]*`)|\b(\d+)\b|\b([A-Za-z_]\w*)\b/g;
  let out = "";
  let last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    const [t, com, str, num, word] = m;
    if (com) out += `<span class="tk-com">${esc(t)}</span>`;
    else if (str) out += `<span class="tk-str">${esc(t)}</span>`;
    else if (num) out += `<span class="tk-num">${t}</span>`;
    else if (KEYWORDS.has(word)) out += `<span class="tk-kw">${t}</span>`;
    else if (BUILTINS.has(word)) out += `<span class="tk-bi">${t}</span>`;
    else if (code[m.index! + t.length] === "(") out += `<span class="tk-fn">${t}</span>`;
    else out += esc(t);
    last = m.index! + t.length;
  }
  return out + esc(code.slice(last)) + "\n";
}

export function CodeEditor({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const html = useMemo(() => highlight(value), [value]);
  const lines = value.split("\n").length;

  return (
    <div className="editor relative flex h-full min-h-64 overflow-hidden font-mono text-[13px] leading-[1.55]">
      <div ref={gutterRef} className="select-none overflow-hidden bg-night/80 px-2 py-3 text-right text-slate" aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <div className="relative flex-1">
        <pre ref={preRef} className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre px-3 py-3 text-bone" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          value={value}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Your realm code"
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            const t = e.currentTarget;
            if (preRef.current) {
              preRef.current.scrollTop = t.scrollTop;
              preRef.current.scrollLeft = t.scrollLeft;
            }
            if (gutterRef.current) gutterRef.current.scrollTop = t.scrollTop;
          }}
          onKeyDown={(e) => {
            e.stopPropagation(); // do not move the gnome while typing
            if (e.key === "Tab") {
              e.preventDefault();
              const t = e.currentTarget;
              const { selectionStart: a, selectionEnd: b } = t;
              onChange(value.slice(0, a) + "\t" + value.slice(b));
              requestAnimationFrame(() => t.setSelectionRange(a + 1, a + 1));
            }
          }}
          className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent px-3 py-3 text-transparent caret-gold outline-none disabled:opacity-70"
          style={{ tabSize: 4 }}
        />
      </div>
    </div>
  );
}
