import type { Capture, Frame } from "./types.ts";
import { readRecords } from "./pcap.ts";
import { decode } from "./decode.ts";

/** Parse a pcap or pcapng file entirely in the browser. Nothing is uploaded. */
export function parseCapture(name: string, buf: ArrayBuffer): Capture {
  const records = readRecords(buf).sort((a, b) => a.ts - b.ts);
  const startedAt = records[0]?.ts ?? 0;
  const frames: Frame[] = [];
  let skipped = 0;

  for (const rec of records) {
    const decoded = decode(rec);
    if (!decoded) {
      skipped++;
      continue;
    }
    frames.push({ ...decoded, i: frames.length, t: rec.ts - startedAt, len: rec.origLen });
  }
  const duration = frames.length ? frames[frames.length - 1].t : 0;
  return { name, frames, startedAt, duration, skipped };
}
