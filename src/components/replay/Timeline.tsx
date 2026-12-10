"use client";

import { useMemo } from "react";
import type { Capture } from "@/capture/types.ts";
import type { Finding } from "@/analysis/types.ts";
import type { Playback } from "@/hooks/usePlayback";
import { clock } from "@/lib/format";

const BINS = 200;
const SPEEDS = [0.5, 1, 2, 5, 10];

interface Props {
  capture: Capture;
  findings: Finding[];
  playback: Playback;
}

/** Full-width scrubber: traffic volume is the track, attacks are red, drag anywhere. */
export function Timeline({ capture, findings, playback }: Props) {
  const { time, setTime, playing, toggle, speed, setSpeed } = playback;
  const duration = Math.max(capture.duration, 0.001);

  const bins = useMemo(() => {
    const counts = new Array(BINS).fill(0);
    for (const f of capture.frames) counts[Math.min(BINS - 1, Math.floor((f.t / duration) * BINS))]++;
    const max = Math.max(1, ...counts);
    return counts.map((c) => c / max);
  }, [capture.frames, duration]);

  const inAttack = (t: number) => findings.some((f) => t >= f.start && t <= f.end);
  const pct = (t: number) => `${(t / duration) * 100}%`;

  return (
    <div className="absolute inset-x-0 bottom-0 h-36">
      <div className="flex items-baseline gap-6 px-10 pb-3">
        <button onClick={toggle} className="w-24 text-left text-2xl font-semibold tracking-tight hover:text-alert">
          {playing ? "Pause" : "Play"}
        </button>
        <span className="font-mono text-2xl tabular-nums">{clock(time)}</span>
        <span className="font-mono text-sm opacity-40">/ {clock(duration)}</span>
        <div className="ml-auto flex gap-4">
          <button onClick={() => setTime(Math.max(0, time - 5))} className="label hover:opacity-100">−5s</button>
          <button onClick={() => setTime(Math.min(duration, time + 5))} className="label hover:opacity-100">+5s</button>
          {SPEEDS.map((s) => (
            <button key={s} onClick={() => setSpeed(s)} className={`label hover:opacity-100 ${speed === s ? "!opacity-100 text-alert" : ""}`}>{s}×</button>
          ))}
        </div>
      </div>

      <div className="relative h-[calc(100%-3.5rem)]">
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {bins.map((h, i) => {
            const t = ((i + 0.5) / BINS) * duration;
            const past = t <= time;
            return (
              <div key={i} className="flex-1"
                style={{
                  height: `${Math.max(3, h * 100)}%`,
                  background: inAttack(t) ? "var(--color-alert)" : "var(--color-tcp)",
                  opacity: past ? 0.9 : 0.22,
                }} />
            );
          })}
        </div>
        {findings.map((f, n) => (
          <div key={f.id} className="label pointer-events-none absolute whitespace-nowrap text-alert !opacity-80"
            style={{ left: pct(f.start), top: n % 2 ? 14 : -2 }}>
            {f.title}
          </div>
        ))}
        <div className="pointer-events-none absolute inset-y-0 w-px bg-white" style={{ left: pct(time) }} />
        <input type="range" min={0} max={duration} step={0.01} value={time}
          onChange={(e) => setTime(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" aria-label="Replay position" />
      </div>
    </div>
  );
}
