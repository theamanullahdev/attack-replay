"use client";

import { useState } from "react";
import { parseCapture } from "@/capture/parse.ts";
import type { Capture } from "@/capture/types.ts";
import { analyze } from "@/analysis/analyze.ts";
import type { Analysis } from "@/analysis/types.ts";
import { buildLabCapture } from "@/lab/scenario.ts";
import { DropZone } from "@/components/upload/DropZone";
import { Replay } from "./Replay";

export function ReplayApp() {
  const [loaded, setLoaded] = useState<{ capture: Capture; analysis: Analysis } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = (name: string, buf: ArrayBuffer) => {
    try {
      const capture = parseCapture(name, buf);
      if (capture.frames.length === 0) throw new Error("No IP or ARP packets found in this capture.");
      setLoaded({ capture, analysis: analyze(capture) });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
    }
  };

  if (!loaded) {
    return (
      <DropZone
        error={error}
        onFile={async (file) => load(file.name, await file.arrayBuffer())}
        onDemo={() => load("lab-demo.pcap", buildLabCapture().buffer as ArrayBuffer)}
      />
    );
  }
  return <Replay key={loaded.capture.name} {...loaded} onClose={() => setLoaded(null)} />;
}
