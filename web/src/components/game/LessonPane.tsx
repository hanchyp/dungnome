"use client";

// Panel kiri tampilan quest: bab mini per lantai dalam beberapa tab kecil
// (Learn · Go vs Gno · Pitfalls · Task · Deeper). Lantai tanpa bab (F5+)
// cukup menampilkan pelajaran singkat dari chain.

import { useState, type ReactNode } from "react";
import { CHAPTERS, type Block } from "@/content/chapters";
import { useWallet } from "@/components/WalletProvider";
import { config } from "@/lib/config";
import type { FloorView } from "@/lib/dungnome";

/** Markdown mini: `kode`, **tebal**, *miring*. */
export function md(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.length > 1) return <code key={i} className="bg-night px-1 text-moss">{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={i} className="text-bone">{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-3">
      {blocks.map((b, i) => {
        if ("p" in b) return <p key={i} className="text-sm leading-relaxed text-bone/90">{md(b.p)}</p>;
        if ("code" in b)
          return (
            <pre key={i} className="overflow-x-auto bg-night p-3 font-mono text-xs leading-relaxed text-ash shadow-[inset_0_0_0_2px_#333c57]">
              {b.code}
            </pre>
          );
        if ("list" in b)
          return (
            <ol key={i} className="flex flex-col gap-1.5 text-sm text-bone/90">
              {b.list.map((li, j) => (
                <li key={j} className="flex gap-2">
                  <span className="font-pixel mt-0.5 text-[9px] text-gold">{j + 1}</span>
                  <span>{md(li)}</span>
                </li>
              ))}
            </ol>
          );
        if ("compare" in b)
          return (
            <div key={i} className="flex flex-col gap-2">
              <div className="font-pixel grid grid-cols-[6rem_1fr_1fr] gap-2 text-[8px]">
                <span />
                <span className="text-sky">GO</span>
                <span className="text-moss">GNO</span>
              </div>
              {b.compare.map((row) => (
                <div key={row.topic} className="grid grid-cols-[6rem_1fr_1fr] gap-2 bg-night/60 p-2 text-xs leading-relaxed">
                  <span className="font-pixel text-[8px] leading-relaxed text-gold">{row.topic}</span>
                  <span className="text-ash">{md(row.go)}</span>
                  <span className="text-bone/90">{md(row.gno)}</span>
                </div>
              ))}
            </div>
          );
        if ("warn" in b)
          return (
            <p key={i} className="flex gap-2 bg-blood/10 px-3 py-2 text-xs leading-relaxed text-bone/90 shadow-[inset_3px_0_0_#b13e53]">
              <span className="text-torch">✖</span>
              <span>{md(b.warn)}</span>
            </p>
          );
        return (
          <p key={i} className="flex gap-2 bg-sky/10 px-3 py-2 text-xs leading-relaxed text-bone/90 shadow-[inset_3px_0_0_#41a6f6]">
            <span className="text-sky">★</span>
            <span>{md(b.tip)}</span>
          </p>
        );
      })}
    </div>
  );
}

type Tab = "learn" | "go" | "pitfalls" | "task" | "deeper";

export function LessonPane({ floor }: { floor: FloorView }) {
  const { mode } = useWallet();
  const ch = CHAPTERS[floor.ID];
  const [tab, setTab] = useState<Tab>(ch ? "learn" : "task");
  const tabs: { id: Tab; label: string }[] = ch
    ? [
        { id: "learn", label: "1 Learn" },
        { id: "go", label: "2 Go vs Gno" },
        { id: "pitfalls", label: "3 Pitfalls" },
        { id: "task", label: "4 Task" },
        { id: "deeper", label: "More" },
      ]
    : [{ id: "task", label: "Task" }];

  const idx = tabs.findIndex((t) => t.id === tab);
  const next = tabs[idx + 1];

  return (
    <section className="flex min-h-0 flex-col gap-3">
      <p className="font-pixel inline-block self-start bg-sky/20 px-2 py-1 text-[9px] text-sky shadow-[inset_0_0_0_2px_#41a6f6]">
        LESSON · {floor.Concept}
      </p>
      <p className="border-l-4 border-gold/60 pl-3 text-xs italic leading-relaxed text-ash">{floor.Lore}</p>

      <div role="tablist" className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === tab}
            onClick={() => setTab(t.id)}
            className={`lesson-tab font-pixel px-2.5 py-1.5 text-[8px] ${t.id === tab ? "is-on" : ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 md:pr-2">
        {tab === "learn" && ch && <Blocks blocks={ch.learn} />}
        {tab === "go" && ch && <Blocks blocks={ch.goVsGno} />}
        {tab === "pitfalls" && ch && <Blocks blocks={ch.pitfalls} />}
        {tab === "deeper" && ch && (
          <ul className="flex flex-col gap-2">
            {ch.deeper.map((l) => (
              <li key={l.href}>
                <a className="flex items-center gap-2 bg-night/60 px-3 py-2 text-sm text-sky hover:bg-night" href={l.href} target="_blank" rel="noreferrer">
                  📜 {l.label} <span className="ml-auto text-ash">↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {tab === "task" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-bone/90">{md(floor.Lesson)}</p>
            <div>
              <p className="font-pixel mb-2 text-[9px] text-gold">YOUR REALM MUST PROVIDE</p>
              <pre className="overflow-x-auto bg-night p-3 font-mono text-xs text-moss shadow-[inset_0_0_0_2px_#333c57]">{floor.Iface}</pre>
            </div>
            <details className="text-xs text-ash">
              <summary className="font-pixel cursor-pointer text-[9px] text-torch">💡 HINT (open if stuck)</summary>
              <p className="mt-2 leading-relaxed">{floor.Hint}</p>
            </details>
            <ol className="flex flex-col gap-1 text-[11px] text-slate">
              <li>1. Fill in the TODO in the code →</li>
              <li>2. Press Deploy &amp; Submit{mode === "adena" ? " and approve twice in Adena" : " (your game wallet signs it)"}</li>
              <li>3. The altar tests your realm on {config.chainId}</li>
            </ol>
          </div>
        )}

        {next && (
          <button onClick={() => setTab(next.id)} className="font-pixel mt-5 text-[9px] text-gold hover:text-bone">
            Next: {next.label.replace(/^\d /, "")} ▶
          </button>
        )}
      </div>
    </section>
  );
}
