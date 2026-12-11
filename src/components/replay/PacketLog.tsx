"use client";

import type { Capture } from "@/capture/types.ts";
import type { Analysis } from "@/analysis/types.ts";
import { upperBound } from "@/lib/search";
import { PROTO_COLOR, clock } from "@/lib/format";
import { serviceName } from "@/analysis/serviceLookup.ts";

const ROWS = 16;

/** A live stream of the latest packets, fading out as it scrolls. */
export function PacketLog({ capture, analysis, time }: { capture: Capture; analysis: Analysis; time: number }) {
  const end = upperBound(capture.frames, time);
  const rows = capture.frames.slice(Math.max(0, end - ROWS), end).reverse();

  return (
    <aside className="on-map pointer-events-none order-5 px-5 pb-12 pt-4 font-mono text-[11px] leading-[1.7] [mask-image:linear-gradient(to_bottom,black_40%,transparent)] lg:absolute lg:right-10 lg:top-8 lg:w-[26rem] lg:p-0">
      <div className="label mb-3 lg:text-right">Wire</div>
      {rows.map((f, i) => {
        const hostile = analysis.attackers.has(analysis.nodeOf[f.i].src);
        return (
          <div key={f.i} className={`flex gap-3 whitespace-nowrap lg:justify-end ${hostile ? "text-alert" : ""}`} style={{ opacity: Math.max(0.3, 1 - i * 0.05) }}>
            <span className="opacity-50">{clock(f.t)}</span>
            <span>{f.src} → {f.dst}</span>
            <span style={{ color: hostile ? undefined : PROTO_COLOR[f.proto] }}>{serviceName(f.dport) ?? serviceName(f.sport) ?? f.proto}</span>
            <span className="hidden w-40 truncate text-right opacity-70 sm:inline">{f.info}</span>
          </div>
        );
      })}
    </aside>
  );
}
