import type { Frame, Proto, RawRecord } from "./types.ts";
import { TCP } from "./types.ts";
import { ipv4, ipv6, mac } from "./addr.ts";

const ETH_IPV4 = 0x0800;
const ETH_IPV6 = 0x86dd;
const ETH_ARP = 0x0806;
const VLAN = new Set([0x8100, 0x88a8]);

type Partial = Omit<Frame, "i" | "t" | "len">;

/** Decode one record into a Frame, or null if it is not something we can map. */
export function decode(rec: RawRecord): Partial | null {
  const b = rec.data;
  switch (rec.linkType) {
    case 1: return ethernet(b);
    case 113: return b.length >= 16 ? byEtherType(b, (b[14] << 8) | b[15], 16) : null; // Linux cooked
    case 276: return b.length >= 20 ? byEtherType(b, (b[0] << 8) | b[1], 20) : null; // Linux cooked v2
    case 101: case 12: case 14: return rawIp(b, 0);
    case 0: return rawIp(b, 4); // BSD loopback
    default: return null;
  }
}

function ethernet(b: Uint8Array): Partial | null {
  if (b.length < 14) return null;
  let type = (b[12] << 8) | b[13];
  let off = 14;
  while (VLAN.has(type) && b.length >= off + 4) {
    type = (b[off + 2] << 8) | b[off + 3];
    off += 4;
  }
  const frame = byEtherType(b, type, off);
  return frame && { ...frame, dstMac: mac(b, 0), srcMac: mac(b, 6) };
}

function byEtherType(b: Uint8Array, type: number, off: number): Partial | null {
  if (type === ETH_IPV4) return ip4(b, off);
  if (type === ETH_IPV6) return ip6(b, off);
  if (type === ETH_ARP) return arp(b, off);
  return null;
}

function rawIp(b: Uint8Array, off: number): Partial | null {
  if (b.length <= off) return null;
  const version = b[off] >> 4;
  return version === 4 ? ip4(b, off) : version === 6 ? ip6(b, off) : null;
}

function ip4(b: Uint8Array, off: number): Partial | null {
  if (b.length < off + 20) return null;
  const ihl = (b[off] & 0x0f) * 4;
  const proto = b[off + 9];
  const fragOffset = ((b[off + 6] & 0x1f) << 8) | b[off + 7];
  const src = ipv4(b, off + 12);
  const dst = ipv4(b, off + 16);
  if (fragOffset !== 0) return { src, dst, proto: "OTHER", info: "IP fragment" };
  return transport(b, off + ihl, proto, src, dst);
}

function ip6(b: Uint8Array, off: number): Partial | null {
  if (b.length < off + 40) return null;
  let next = b[off + 6];
  let l4 = off + 40;
  // Skip common extension headers: hop-by-hop, routing, destination options, fragment.
  while ([0, 43, 60, 44].includes(next) && b.length >= l4 + 8) {
    const len = next === 44 ? 8 : (b[l4 + 1] + 1) * 8;
    next = b[l4];
    l4 += len;
  }
  return transport(b, l4, next, ipv6(b, off + 8), ipv6(b, off + 24));
}

function transport(b: Uint8Array, off: number, proto: number, src: string, dst: string): Partial {
  if (proto === 6 && b.length >= off + 14) {
    const sport = (b[off] << 8) | b[off + 1];
    const dport = (b[off + 2] << 8) | b[off + 3];
    const tcpFlags = b[off + 13];
    return { src, dst, proto: "TCP", sport, dport, tcpFlags, info: `${sport} → ${dport} [${flagNames(tcpFlags)}]` };
  }
  if (proto === 17 && b.length >= off + 8) {
    const sport = (b[off] << 8) | b[off + 1];
    const dport = (b[off + 2] << 8) | b[off + 3];
    return { src, dst, proto: "UDP", sport, dport, info: `${sport} → ${dport}${udpHint(sport, dport)}` };
  }
  if ((proto === 1 || proto === 58) && b.length > off) {
    const icmpType = b[off];
    const p: Proto = proto === 1 ? "ICMP" : "ICMPv6";
    return { src, dst, proto: p, icmpType, info: `${p} type ${icmpType}${icmpType === 8 || icmpType === 128 ? " (ping)" : ""}` };
  }
  return { src, dst, proto: "OTHER", info: `IP protocol ${proto}` };
}

function arp(b: Uint8Array, off: number): Partial | null {
  if (b.length < off + 28) return null;
  const arpOp = (b[off + 6] << 8) | b[off + 7];
  const src = ipv4(b, off + 14);
  const dst = ipv4(b, off + 24);
  const senderMac = mac(b, off + 8);
  const info = arpOp === 1 ? `Who has ${dst}? Tell ${src}` : `${src} is at ${senderMac}`;
  return { src, dst, proto: "ARP", arpOp, info, srcMac: senderMac };
}

export function flagNames(f: number): string {
  const names: [number, string][] = [[TCP.SYN, "SYN"], [TCP.ACK, "ACK"], [TCP.FIN, "FIN"], [TCP.RST, "RST"], [TCP.PSH, "PSH"]];
  return names.filter(([bit]) => f & bit).map(([, n]) => n).join(", ");
}

const UDP_NAMES: Record<number, string> = { 53: "DNS", 67: "DHCP", 68: "DHCP", 123: "NTP", 443: "QUIC", 5353: "mDNS", 1900: "SSDP" };

function udpHint(sport: number, dport: number): string {
  const name = UDP_NAMES[dport] ?? UDP_NAMES[sport];
  return name ? ` ${name}` : "";
}
