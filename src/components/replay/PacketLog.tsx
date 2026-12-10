"use client";

import type { Capture } from "@/capture/types.ts";
import type { Analysis } from "@/analysis/types.ts";
import { upperBound } from "@/lib/search";
import { PROTO_COLOR, clock } from "@/lib/format";

const ROWS = 16;

/** A live stream of the latest packets, fading out as it scrolls. */
export function PacketLog({ capture, analysis, time }: { capture: Capture; analysis: Analysis; time: number }) {
  const end = upperBound(capture.frames, time);
  const rows = capture.frames.slice(Math.max(0, end - ROWS), end).reverse();

  return (
    <aside className="on-map pointer-events-none absolute right-10 top-8 w-[26rem] font-mono text-[11px] leading-[1.7] [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
      <div className="label mb-3 text-right">Wire</div>
      {rows.map((f, i) => {
        const hostile = analysis.attackers.has(analysis.nodeOf[f.i].src);
        return (
          <div key={f.i} className={`flex justify-end gap-3 whitespace-nowrap ${hostile ? "text-alert" : ""}`} style={{ opacity: Math.max(0.3, 1 - i * 0.05) }}>
            <span className="opacity-50">{clock(f.t)}</span>
            <span>{f.src} → {f.dst}</span>
            <span style={{ color: hostile ? undefined : PROTO_COLOR[f.proto] }}>{f.proto}</span>
            <span className="w-40 truncate text-right opacity-70">{f.info}</span>
          </div>
        );
      })}
    </aside>
  );
}
