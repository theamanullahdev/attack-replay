/** Minimal packet builders and a pcap writer, used to make our own lab captures. */

export interface PcapRecord {
  ts: number;
  data: Uint8Array;
}

export function writePcap(records: PcapRecord[]): Uint8Array {
  const total = 24 + records.reduce((s, r) => s + 16 + r.data.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint32(0, 0xa1b2c3d4, true);
  v.setUint16(4, 2, true);
  v.setUint16(6, 4, true);
  v.setUint32(16, 65535, true);
  v.setUint32(20, 1, true); // Ethernet
  let off = 24;
  for (const r of records) {
    const sec = Math.floor(r.ts);
    v.setUint32(off, sec, true);
    v.setUint32(off + 4, Math.round((r.ts - sec) * 1e6), true);
    v.setUint32(off + 8, r.data.length, true);
    v.setUint32(off + 12, r.data.length, true);
    out.set(r.data, off + 16);
    off += 16 + r.data.length;
  }
  return out;
}

const macBytes = (m: string) => m.split(":").map((x) => parseInt(x, 16));
const ipBytes = (ip: string) => ip.split(".").map(Number);
const u16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];

export function ether(srcMac: string, dstMac: string, type: number, payload: number[]): Uint8Array {
  return Uint8Array.from([...macBytes(dstMac), ...macBytes(srcMac), ...u16(type), ...payload]);
}

export function ipv4(src: string, dst: string, proto: number, payload: number[], ttl = 64): number[] {
  const header = [0x45, 0, ...u16(20 + payload.length), 0, 0, 0x40, 0, ttl, proto, 0, 0, ...ipBytes(src), ...ipBytes(dst)];
  let sum = 0;
  for (let i = 0; i < 20; i += 2) sum += (header[i] << 8) | header[i + 1];
  while (sum > 0xffff) sum = (sum & 0xffff) + (sum >> 16);
  const check = ~sum & 0xffff;
  header[10] = check >> 8;
  header[11] = check & 0xff;
  return [...header, ...payload];
}

export function tcp(sport: number, dport: number, flags: number, seq = 0, ack = 0, payloadLen = 0): number[] {
  return [...u16(sport), ...u16(dport), ...u32(seq), ...u32(ack), 0x50, flags, ...u16(64240), 0, 0, 0, 0, ...new Array(payloadLen).fill(0)];
}

export function udp(sport: number, dport: number, payloadLen = 0): number[] {
  return [...u16(sport), ...u16(dport), ...u16(8 + payloadLen), 0, 0, ...new Array(payloadLen).fill(0)];
}

export function arp(op: 1 | 2, senderMac: string, senderIp: string, targetMac: string, targetIp: string): number[] {
  return [0, 1, 0x08, 0x00, 6, 4, ...u16(op), ...macBytes(senderMac), ...ipBytes(senderIp), ...macBytes(targetMac), ...ipBytes(targetIp)];
}
