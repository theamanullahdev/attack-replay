import type { Frame } from "../capture/types.ts";
import { isGroup, isPrivate } from "../capture/addr.ts";
import type { Device, Edge } from "./types.ts";

export const INTERNET_ID = "internet";
export const BROADCAST_ID = "broadcast";
const MAX_HOSTS = 40;

/** Collapse addresses into map nodes: each local host, plus one Internet and one Broadcast node. */
export function nodeFor(ip: string): string {
  if (isGroup(ip)) return BROADCAST_ID;
  return isPrivate(ip) ? ip : INTERNET_ID;
}

export function buildDevices(frames: Frame[]) {
  const devices = new Map<string, Device>();
  const edges = new Map<string, Edge>();
  const macVotes = new Map<string, number>(); // dst MACs of internet-bound frames: the gateway
  const real = new Set<string>(); // hosts that sent something or got real (non-ARP) traffic

  const touch = (id: string, ip: string, mac?: string) => {
    let d = devices.get(id);
    if (!d) {
      const kind = id === INTERNET_ID ? "internet" : id === BROADCAST_ID ? "broadcast" : "host";
      d = { id, label: id === INTERNET_ID ? "Internet" : id === BROADCAST_ID ? "Broadcast" : ip, kind, ips: [], macs: [], packets: 0 };
      devices.set(id, d);
    }
    d.packets++;
    if (d.kind === "host") {
      if (!d.ips.includes(ip)) d.ips.push(ip);
      if (mac && !d.macs.includes(mac) && mac !== "ff:ff:ff:ff:ff:ff") d.macs.push(mac);
    }
  };

  const nodeOf = frames.map((f) => {
    const src = nodeFor(f.src);
    const dst = nodeFor(f.dst);
    touch(src, f.src, f.proto === "ARP" ? undefined : f.srcMac);
    touch(dst, f.dst);
    real.add(src);
    if (f.proto !== "ARP") real.add(dst);
    if (dst === INTERNET_ID && f.dstMac) macVotes.set(f.dstMac, (macVotes.get(f.dstMac) ?? 0) + 1);
    if (src !== dst) {
      const key = src < dst ? `${src}|${dst}` : `${dst}|${src}`;
      const e = edges.get(key) ?? { a: src, b: dst, packets: 0 };
      e.packets++;
      edges.set(key, e);
    }
    return { src, dst };
  });

  markGateway(devices, macVotes);
  // An ARP sweep asks about addresses nobody owns. Those are not devices.
  const keep = topDevices([...devices.values()].filter((d) => d.kind !== "host" || real.has(d.id)));
  return {
    devices: keep,
    edges: [...edges.values()].filter((e) => keep.some((d) => d.id === e.a) && keep.some((d) => d.id === e.b)),
    nodeOf,
  };
}

function markGateway(devices: Map<string, Device>, macVotes: Map<string, number>) {
  const gwMac = [...macVotes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const byMac = gwMac && [...devices.values()].find((d) => d.macs[0] === gwMac);
  const fallback = [...devices.values()].find((d) => d.kind === "host" && /\.1$/.test(d.id));
  const gw = byMac || fallback;
  if (gw) {
    gw.kind = "gateway";
    gw.label = `${gw.id} (gateway)`;
  }
}

function topDevices(all: Device[]): Device[] {
  const special = all.filter((d) => d.kind !== "host");
  const hosts = all.filter((d) => d.kind === "host").sort((a, b) => b.packets - a.packets).slice(0, MAX_HOSTS);
  return [...special, ...hosts];
}
