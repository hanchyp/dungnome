"use client";

// Left pane of the quest view, HackQuest style: a few short lessons, each
// ending with one check question, then the floor's task. Progress per floor
// is kept in localStorage; clearing the floor itself is proven on-chain.

import { useMemo, useState, type ReactNode } from "react";
import { CHAPTERS, type Block } from "@/content/chapters";
import { lessonsFor, type Check } from "@/content/lessons";
import type { FloorView } from "@/lib/dungnome";
import { track } from "@/lib/streak";
import { play } from "@/lib/audio";

/** Mini markdown: `code`, **bold**, *italic*. */
export function md(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.length > 1) return <code key={i} className="bg-night px-1 text-moss">{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={i} className="text-bone">{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function Blocks({ blocks }: { blocks: Block[] }) {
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

const progressKey = (floor: string) => `dungnome:lessons:${floor}`;

/** How many lessons of a floor the player has finished (stored in the browser). */
export function lessonsDone(floorID: string): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(progressKey(floorID)) ?? 0) || 0;
}

function CheckQuestion({ check, solved, onSolved }: { check: Check; solved: boolean; onSolved: () => void }) {
  const [pick, setPick] = useState<number | null>(solved ? check.answer : null);
  const right = pick === check.answer;
  return (
    <div className="flex flex-col gap-2 bg-night/60 p-3 shadow-[inset_0_0_0_2px_#333c57]">
      <p className="font-pixel text-[8px] text-gold">CHECK</p>
      <p className="text-sm text-bone">{md(check.q)}</p>
      <div className="flex flex-col gap-1.5">
        {check.options.map((o, i) => {
          const state = pick === null ? "" : i === check.answer && right ? "is-right" : i === pick ? "is-wrong" : "";
          return (
            <button
              key={i}
              disabled={right}
              onClick={() => {
                setPick(i);
                play(i === check.answer ? "correct" : "wrong");
                if (i === check.answer) onSolved();
              }}
              className={`quiz-option px-3 py-2 text-left text-xs ${state}`}
            >
              <span className="font-pixel mr-2 text-[8px] text-ash">{"ABCD"[i]}</span>
              {md(o)}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <p className={`text-xs leading-relaxed ${right ? "text-moss" : "text-torch"}`}>
          {right ? "✔ " : "✖ Not quite. "}
          {md(check.why)}
          {!right && " Try again."}
        </p>
      )}
    </div>
  );
}

export function LessonPane({ floor, task }: { floor: FloorView; task: ReactNode }) {
  const lessons = useMemo(() => lessonsFor(floor.ID, floor.Lesson), [floor.ID, floor.Lesson]);
  const deeper = CHAPTERS[floor.ID]?.deeper;
  // The quest view only opens in the browser (and is keyed by floor), so
  // progress can be read once at mount; start at the first unfinished lesson.
  const [done, setDone] = useState(() => Math.min(lessonsDone(floor.ID), lessons.length));
  const [page, setPage] = useState(done);

  const finish = (i: number) => {
    if (i + 1 <= done) return;
    setDone(i + 1);
    localStorage.setItem(progressKey(floor.ID), String(i + 1));
    track("lesson");
  };

  const taskPage = lessons.length; // the last page is the task
  const lesson = lessons[page];
  const canNext = page < taskPage && (!lesson?.check || done > page);

  return (
    <section className="flex min-h-0 flex-col gap-3">
      <p className="font-pixel inline-block self-start bg-sky/20 px-2 py-1 text-[9px] text-sky shadow-[inset_0_0_0_2px_#41a6f6]">
        {floor.Concept}
      </p>
      <p className="border-l-4 border-gold/60 pl-3 text-xs italic leading-relaxed text-ash">{floor.Lore}</p>

      {/* Lesson map: one pip per lesson, then the task */}
      <nav aria-label="Lessons" className="flex flex-wrap items-center gap-1.5">
        {lessons.map((l, i) => (
          <button
            key={i}
            onClick={() => i <= done && setPage(i)}
            disabled={i > done}
            title={l.title}
            className={`lesson-tab font-pixel px-2.5 py-1.5 text-[8px] ${i === page ? "is-on" : ""} ${i < done ? "is-done" : ""}`}
          >
            {i < done ? "✔" : i + 1} {l.title}
          </button>
        ))}
        <button
          onClick={() => done >= lessons.length && setPage(taskPage)}
          disabled={done < lessons.length}
          className={`lesson-tab font-pixel px-2.5 py-1.5 text-[8px] ${page === taskPage ? "is-on" : ""}`}
          title={done < lessons.length ? "Finish the lessons first" : "The task"}
        >
          ⚔ Task
        </button>
      </nav>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 md:pr-2">
        {lesson ? (
          <div className="flex flex-col gap-4">
            <p className="font-pixel text-[9px] text-gold">
              LESSON {page + 1}/{lessons.length} · {lesson.title.toUpperCase()}
            </p>
            <Blocks blocks={lesson.blocks} />
            {lesson.check ? (
              <CheckQuestion key={`${floor.ID}-${page}`} check={lesson.check} solved={done > page} onSolved={() => finish(page)} />
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {task}
            {deeper && (
              <details className="text-xs text-ash">
                <summary className="font-pixel cursor-pointer text-[9px] text-sky">📜 GO DEEPER</summary>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {deeper.map((l) => (
                    <li key={l.href}>
                      <a className="text-sky underline hover:text-bone" href={l.href} target="_blank" rel="noreferrer">
                        {l.label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}

        {page < taskPage && (
          <button
            onClick={() => {
              if (!lesson?.check) finish(page);
              setPage(page + 1);
            }}
            disabled={!canNext}
            className="font-pixel mt-5 text-[9px] text-gold hover:text-bone disabled:text-slate"
          >
            {page + 1 < taskPage ? `Next: ${lessons[page + 1].title} ▶` : "To the task ⚔"}
            {!canNext && " (answer the check first)"}
          </button>
        )}
      </div>
    </section>
  );
}
