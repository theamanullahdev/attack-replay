import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCapture } from "./parse.ts";
import { ether, ipv4, tcp } from "./writer.ts";

/** Build a tiny little-endian pcapng: section header, one interface, two packets. */
function pcapng(packets: { tsMicros: number; data: Uint8Array }[]): ArrayBuffer {
  const blocks: number[][] = [];
  const u32 = (n: number) => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
  const block = (type: number, body: number[]) => {
    const padded = [...body, ...new Array((4 - (body.length % 4)) % 4).fill(0)];
    const len = 12 + padded.length;
    blocks.push([...u32(type), ...u32(len), ...padded, ...u32(len)]);
  };
  block(0x0a0d0d0a, [...u32(0x1a2b3c4d), 1, 0, 0, 0, ...new Array(8).fill(0xff)]);
  block(1, [1, 0, 0, 0, ...u32(65535)]);
  for (const p of packets) {
    block(6, [...u32(0), ...u32(Math.floor(p.tsMicros / 2 ** 32)), ...u32(p.tsMicros % 2 ** 32), ...u32(p.data.length), ...u32(p.data.length), ...p.data]);
  }
  return Uint8Array.from(blocks.flat()).buffer;
}

test("parses pcapng with enhanced packet blocks", () => {
  const a = { ip: "10.0.0.5", mac: "02:00:00:00:00:05" };
  const b = { ip: "10.0.0.9", mac: "02:00:00:00:00:09" };
  const syn = ether(a.mac, b.mac, 0x0800, ipv4(a.ip, b.ip, 6, tcp(5000, 22, 2)));
  const start = 1_796_000_000_000_000;
  const cap = parseCapture("t.pcapng", pcapng([{ tsMicros: start, data: syn }, { tsMicros: start + 1_500_000, data: syn }]));
  assert.equal(cap.frames.length, 2);
  assert.equal(cap.frames[0].src, "10.0.0.5");
  assert.equal(cap.frames[0].dport, 22);
  assert.ok(Math.abs(cap.frames[1].t - 1.5) < 1e-6);
});
