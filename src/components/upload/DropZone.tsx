"use client";

import { useState } from "react";

interface Props {
  onFile: (file: File) => void;
  onDemo: () => void;
  error: string | null;
}

/** The whole page is the drop target. */
export function DropZone({ onFile, onDemo, error }: Props) {
  const [over, setOver] = useState(false);

  return (
    <main
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
      }}
      className={`relative flex min-h-dvh flex-col justify-between gap-10 overflow-hidden px-6 py-8 md:px-[6vw] md:py-10 transition-colors ${over ? "bg-[#0b1626]" : ""}`}
    >
      <div className="label">HACKRISE&apos;26 / network forensics, replayed</div>

      <div>
        <h1 className="text-[clamp(4rem,13vw,13rem)] font-semibold leading-[0.8] tracking-[-0.05em]">
          Attack
          <br />
          <span className="text-alert">Replay.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-snug opacity-70 md:text-xl">
          Drop a .pcap or .pcapng anywhere on this page. Watch every device, every packet, and the one who started it. Rewind as often as you like.
        </p>
        {error && <p className="mt-4 font-mono text-sm text-alert">{error}</p>}
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-baseline sm:gap-8">
          <label className="cursor-pointer border-b border-text/40 pb-1 text-lg hover:border-text">
            Choose a file
            <input type="file" accept=".pcap,.pcapng,.cap" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          </label>
          <button onClick={onDemo} className="border-b border-alert pb-1 text-lg text-alert">
            Replay the lab attack →
          </button>
        </div>
        <p className="label max-w-xs md:text-right">Parsed in your browser. Nothing is uploaded.</p>
      </div>

      {over && <div className="pointer-events-none absolute inset-6 border border-dashed border-tcp" />}
    </main>
  );
}
