"use client";

import type { Finding } from "@/analysis/types.ts";
import { clock } from "@/lib/format";
import { EXPLAIN } from "@/analysis/explain.ts";

interface Props {
  findings: Finding[];
  focus: string | null;
  time: number;
  onFocus: (f: Finding) => void;
}

export function Findings({ findings, focus, time, onFocus }: Props) {
  return (
    <section className="on-map order-4 px-5 pt-8 lg:absolute lg:left-10 lg:top-36 lg:w-[22rem] lg:p-0">
      <div className="label mb-4">What happened</div>
      {findings.length === 0 && <p className="text-2xl leading-snug opacity-60">No attack patterns. Just conversations.</p>}
      <ol>
        {findings.map((f, n) => {
          const live = time >= f.start && time <= f.end + 0.5;
          const dim = focus && focus !== f.id && !live;
          return (
            <li key={f.id} className="mb-5">
              <button onClick={() => onFocus(f)} className={`group text-left transition-opacity ${dim ? "opacity-35" : ""}`}>
                <div className="flex items-baseline gap-3">
                  <span className={`font-mono text-sm ${live ? "text-alert" : "opacity-40"}`}>{String(n + 1).padStart(2, "0")}</span>
                  <span className={`text-2xl font-semibold leading-none lg:text-3xl tracking-tight group-hover:underline ${live || focus === f.id ? "text-alert" : ""}`}>
                    {f.title}
                  </span>
                  <span className="font-mono text-sm opacity-50">{clock(f.start)}</span>
                </div>
                <p className="ml-8 mt-1 text-sm leading-snug opacity-65">{f.detail}</p>
              </button>
              {focus === f.id && EXPLAIN[f.kind] && (
                <div className="ml-8 mt-3 space-y-2 border-l border-alert/60 pl-3 text-sm leading-snug">
                  <p><span className="label !opacity-70">What it means </span>{EXPLAIN[f.kind]!.what}</p>
                  <p><span className="label !opacity-70">How to defend </span>{EXPLAIN[f.kind]!.defend}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
