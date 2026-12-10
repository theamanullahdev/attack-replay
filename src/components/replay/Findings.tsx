"use client";

import type { Finding } from "@/analysis/types.ts";
import { clock } from "@/lib/format";

interface Props {
  findings: Finding[];
  focus: string | null;
  time: number;
  onFocus: (f: Finding) => void;
}

export function Findings({ findings, focus, time, onFocus }: Props) {
  return (
    <section className="on-map absolute left-10 top-36 w-[22rem]">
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
                  <span className={`text-3xl font-semibold leading-none tracking-tight group-hover:underline ${live || focus === f.id ? "text-alert" : ""}`}>
                    {f.title}
                  </span>
                  <span className="font-mono text-sm opacity-50">{clock(f.start)}</span>
                </div>
                <p className="ml-8 mt-1 text-sm leading-snug opacity-65">{f.detail}</p>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
