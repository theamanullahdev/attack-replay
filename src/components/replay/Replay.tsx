"use client";

import { useState } from "react";
import type { Capture } from "@/capture/types.ts";
import type { Analysis } from "@/analysis/types.ts";
import { usePlayback } from "@/hooks/usePlayback";
import { DeviceMap } from "./DeviceMap";
import { Timeline } from "./Timeline";
import { Findings } from "./Findings";
import { PacketLog } from "./PacketLog";

interface Props {
  capture: Capture;
  analysis: Analysis;
  onClose: () => void;
}

export function Replay({ capture, analysis, onClose }: Props) {
  const playback = usePlayback(capture.duration);
  const [focus, setFocus] = useState<string | null>(null);
  const focused = analysis.findings.find((f) => f.id === focus) ?? null;

  return (
    <main className="relative h-dvh overflow-hidden">
      <div className="absolute inset-x-0 top-0 bottom-36 pl-[24vw] pr-[20vw]">
        <DeviceMap capture={capture} analysis={analysis} time={playback.time} speed={playback.speed} focused={focused} />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[36vw] bg-gradient-to-r from-ink via-ink/85 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[30vw] bg-gradient-to-l from-ink via-ink/80 to-transparent" />

      <header className="on-map absolute left-10 top-8">
        <button onClick={onClose} className="label hover:opacity-100">← Attack Replay</button>
        <div className="mt-2 font-mono text-sm">{capture.name}</div>
        <div className="label mt-1">
          {capture.frames.length} packets · {capture.duration.toFixed(1)}s{capture.skipped > 0 ? ` · ${capture.skipped} not decoded` : ""}
        </div>
      </header>

      <Findings
        findings={analysis.findings}
        focus={focus}
        time={playback.time}
        onFocus={(f) => {
          setFocus(f.id);
          playback.setTime(Math.max(0, f.start - 0.5));
        }}
      />
      <PacketLog capture={capture} analysis={analysis} time={playback.time} />
      <Timeline capture={capture} findings={analysis.findings} playback={playback} />
    </main>
  );
}
