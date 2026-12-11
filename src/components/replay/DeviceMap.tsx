"use client";

import { useMemo } from "react";
import type { Capture } from "@/capture/types.ts";
import type { Analysis, Finding } from "@/analysis/types.ts";
import { VIEW, layoutDevices } from "@/analysis/layout.ts";
import { upperBound } from "@/lib/search";
import { PROTO_COLOR } from "@/lib/format";

interface Props {
  capture: Capture;
  analysis: Analysis;
  time: number;
  speed: number;
  focused: Finding | null;
}

const MAX_DOTS = 250;

export function DeviceMap({ capture, analysis, time, speed, focused }: Props) {
  const pos = useMemo(() => layoutDevices(analysis.devices), [analysis.devices]);
  const maxEdge = Math.max(1, ...analysis.edges.map((e) => e.packets));
  const involved = new Set(focused ? [focused.attacker, ...focused.victims] : []);

  // A packet is drawn while it "travels": from its timestamp until travel seconds later.
  const travel = 0.4 * Math.max(1, speed);
  const hi = upperBound(capture.frames, time);
  const lo = upperBound(capture.frames, time - travel);
  const stride = Math.max(1, Math.ceil((hi - lo) / MAX_DOTS));
  const dots = [];
  for (let i = lo; i < hi; i += stride) {
    const f = capture.frames[i];
    const { src, dst } = analysis.nodeOf[i];
    const a = pos.get(src);
    const b = pos.get(dst);
    if (!a || !b || src === dst) continue;
    const p = Math.min(1, (time - f.t) / travel);
    const hostile = analysis.attackers.has(src);
    dots.push(
      <circle key={i} cx={a.x + (b.x - a.x) * p} cy={a.y + (b.y - a.y) * p} r={hostile ? 5 : 3.5} fill={hostile ? "var(--color-alert)" : PROTO_COLOR[f.proto]} />,
    );
  }

  return (
    <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="h-full w-full overflow-visible">
      {analysis.edges.map((e) => {
        const a = pos.get(e.a)!;
        const b = pos.get(e.b)!;
        const hot = involved.has(e.a) && involved.has(e.b);
        return (
          <line key={`${e.a}|${e.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={hot ? "var(--color-alert)" : "var(--color-text)"}
            strokeOpacity={hot ? 0.9 : 0.1}
            strokeWidth={0.5 + 3 * Math.log1p(e.packets) / Math.log1p(maxEdge)} />
        );
      })}
      {dots}
      {analysis.devices.map((d) => {
        const p = pos.get(d.id)!;
        const attacker = analysis.attackers.has(d.id);
        const big = d.kind !== "host";
        const lit = attacker || involved.has(d.id);
        // Labels on the right half point left, so they never run off a narrow screen.
        const flip = p.x > VIEW.width * 0.6;
        return (
          <g key={d.id}>
            {attacker && <circle cx={p.x} cy={p.y} r={14} fill="none" stroke="var(--color-alert)" strokeWidth={1.5} className="attacker-pulse" />}
            <circle cx={p.x} cy={p.y} r={attacker ? 10 : big ? 8 : 5}
              fill={attacker ? "var(--color-alert)" : lit ? "white" : "var(--color-text)"} opacity={attacker || lit || big ? 1 : 0.7} />
            <text x={attacker ? p.x : flip ? p.x - 12 : p.x + 12} y={attacker ? p.y + 40 : p.y + 4}
              textAnchor={attacker ? "middle" : flip ? "end" : "start"}
              className={`font-mono ${attacker ? "text-[26px] font-semibold lg:text-[15px]" : big ? "text-[22px] uppercase tracking-[0.15em] lg:text-[13px]" : "text-[20px] lg:text-[11px]"}`}
              fill={attacker ? "var(--color-alert)" : "var(--color-text)"} opacity={attacker || lit || big ? 1 : 0.6}>
              {attacker ? `${d.label} attacker` : d.kind === "internet" ? "Internet" : d.kind === "broadcast" ? "Broadcast" : d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
