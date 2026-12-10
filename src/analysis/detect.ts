import type { Frame } from "../capture/types.ts";
import { TCP } from "../capture/types.ts";
import type { Finding } from "./types.ts";
import { nodeFor } from "./devices.ts";

const AUTH_PORTS: Record<number, string> = { 21: "FTP", 22: "SSH", 23: "Telnet", 445: "SMB", 3389: "RDP", 5900: "VNC" };
const LIMIT = 400;

const isSynOnly = (f: Frame) => f.proto === "TCP" && (f.tcpFlags! & TCP.SYN) !== 0 && (f.tcpFlags! & TCP.ACK) === 0;

interface Bucket {
  frames: Frame[];
  values: Set<string | number>;
}

function group(frames: Frame[], keyOf: (f: Frame) => string | null, valueOf: (f: Frame) => string | number) {
  const out = new Map<string, Bucket>();
  for (const f of frames) {
    const key = keyOf(f);
    if (key === null) continue;
    const b = out.get(key) ?? { frames: [], values: new Set() };
    b.frames.push(f);
    b.values.add(valueOf(f));
    out.set(key, b);
  }
  return out;
}

function finding(kind: Finding["kind"], title: string, detail: string, attacker: string, victims: string[], frames: Frame[]): Finding {
  return {
    id: `${kind}:${attacker}:${victims.join(",")}`,
    kind, title, detail, attacker, victims,
    start: frames[0].t,
    end: frames[frames.length - 1].t,
    frames: frames.slice(0, LIMIT).map((f) => f.i),
  };
}

/** Many ports on one host, half-open. */
function portScans(frames: Frame[]): Finding[] {
  const groups = group(frames, (f) => (isSynOnly(f) ? `${f.src}>${f.dst}` : null), (f) => f.dport!);
  return [...groups].filter(([, b]) => b.values.size >= 20).map(([key, b]) => {
    const [src, dst] = key.split(">");
    return finding("port-scan", "Port scan", `${src} probed ${b.values.size} ports on ${dst}.`, nodeFor(src), [nodeFor(dst)], b.frames);
  });
}

/** One host asking about many addresses (ARP or ping). */
function hostSweeps(frames: Frame[]): Finding[] {
  const probe = (f: Frame) => (f.proto === "ARP" && f.arpOp === 1) || ((f.proto === "ICMP" && f.icmpType === 8) || (f.proto === "ICMPv6" && f.icmpType === 128));
  const groups = group(frames, (f) => (probe(f) ? f.src : null), (f) => f.dst);
  return [...groups].filter(([, b]) => b.values.size >= 15).map(([src, b]) =>
    finding("host-sweep", "Network sweep", `${src} looked for ${b.values.size} different addresses.`, nodeFor(src), [], b.frames),
  );
}

/** Many fresh connections to a login service. */
function bruteForce(frames: Frame[]): Finding[] {
  const groups = group(frames, (f) => (isSynOnly(f) && AUTH_PORTS[f.dport!] ? `${f.src}>${f.dst}>${f.dport}` : null), (f) => f.sport!);
  return [...groups].filter(([, b]) => b.values.size >= 15).map(([key, b]) => {
    const [src, dst, port] = key.split(">");
    const service = AUTH_PORTS[Number(port)];
    return finding("brute-force", `${service} brute force`, `${src} opened ${b.values.size} ${service} sessions to ${dst}.`, nodeFor(src), [nodeFor(dst)], b.frames);
  });
}

/** A flood of half-open connections to one service. */
function synFloods(frames: Frame[]): Finding[] {
  const groups = group(frames, (f) => (isSynOnly(f) ? `${f.dst}:${f.dport}` : null), (f) => f.src);
  return [...groups].filter(([, b]) => b.frames.length >= 500).map(([key, b]) => {
    const counts = new Map<string, number>();
    for (const f of b.frames) counts.set(f.src, (counts.get(f.src) ?? 0) + 1);
    const top = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    const dst = key.slice(0, key.lastIndexOf(":"));
    return finding("syn-flood", "SYN flood", `${b.frames.length} half-open connections to ${key} from ${b.values.size} sources.`, nodeFor(top), [nodeFor(dst)], b.frames);
  });
}

/** One IP claimed by two MACs in ARP replies. The newcomer is the impostor. */
function arpSpoofs(frames: Frame[]): Finding[] {
  const ownerOf = new Map<string, string>(); // mac -> its own IP, from ARP requests and IP traffic
  for (const f of frames) {
    if (f.srcMac && f.proto !== "ARP" && !ownerOf.has(f.srcMac)) ownerOf.set(f.srcMac, f.src);
    if (f.proto === "ARP" && f.arpOp === 1 && f.srcMac && !ownerOf.has(f.srcMac)) ownerOf.set(f.srcMac, f.src);
  }
  const replies = frames.filter((f) => f.proto === "ARP" && f.arpOp === 2 && f.srcMac);
  const groups = group(replies, (f) => f.src, (f) => f.srcMac!);
  const out: Finding[] = [];
  for (const [ip, b] of groups) {
    if (b.values.size < 2) continue;
    const firstMac = b.frames[0].srcMac!;
    const liars = b.frames.filter((f) => f.srcMac !== firstMac);
    const liarMac = liars[0].srcMac!;
    const liarIp = ownerOf.get(liarMac) ?? liarMac;
    out.push(finding("arp-spoof", "ARP spoofing", `${liarIp} (${liarMac}) claims to be ${ip}. Traffic for ${ip} can be intercepted.`, nodeFor(liarIp), [nodeFor(ip)], liars));
  }
  return out;
}

export function detect(frames: Frame[]): Finding[] {
  return [...hostSweeps(frames), ...portScans(frames), ...bruteForce(frames), ...synFloods(frames), ...arpSpoofs(frames)]
    .sort((a, b) => a.start - b.start);
}
