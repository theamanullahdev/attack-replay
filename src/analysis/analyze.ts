import type { Capture } from "../capture/types.ts";
import type { Analysis } from "./types.ts";
import { buildDevices } from "./devices.ts";
import { detect } from "./detect.ts";

export function analyze(capture: Capture): Analysis {
  const { devices, edges, nodeOf } = buildDevices(capture.frames);
  const findings = detect(capture.frames);
  return { devices, edges, nodeOf, findings, attackers: new Set(findings.map((f) => f.attacker)) };
}
