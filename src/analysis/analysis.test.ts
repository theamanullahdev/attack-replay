import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLabCapture } from "../lab/scenario.ts";
import { parseCapture } from "../capture/parse.ts";
import { analyze } from "./analyze.ts";

const bytes = buildLabCapture();
const capture = parseCapture("lab.pcap", bytes.buffer as ArrayBuffer);

test("lab capture parses with nothing skipped", () => {
  assert.ok(capture.frames.length > 1000);
  assert.equal(capture.skipped, 0);
  assert.ok(capture.duration > 55 && capture.duration < 62);
});

test("finds the gateway and the internet node", () => {
  const { devices } = analyze(capture);
  assert.equal(devices.find((d) => d.kind === "gateway")?.id, "192.168.56.1");
  assert.ok(devices.some((d) => d.id === "internet"));
});

test("detects every attack in the lab scenario and blames the attacker", () => {
  const { findings, attackers } = analyze(capture);
  const kinds = findings.map((f) => f.kind).sort();
  assert.deepEqual(kinds, ["arp-spoof", "brute-force", "host-sweep", "port-scan"]);
  assert.deepEqual([...attackers], ["192.168.56.66"]);
});

test("rejects files that are not captures", () => {
  assert.throws(() => parseCapture("x", new Uint8Array(100).buffer));
});
