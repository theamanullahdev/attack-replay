export type Proto = "TCP" | "UDP" | "ICMP" | "ICMPv6" | "ARP" | "OTHER";

export const TCP = { FIN: 1, SYN: 2, RST: 4, PSH: 8, ACK: 16 } as const;

/** One decoded packet. Times are seconds since the first packet. */
export interface Frame {
  i: number;
  t: number;
  len: number;
  srcMac?: string;
  dstMac?: string;
  src: string;
  dst: string;
  proto: Proto;
  sport?: number;
  dport?: number;
  tcpFlags?: number;
  icmpType?: number;
  arpOp?: number;
  info: string;
}

export interface Capture {
  name: string;
  frames: Frame[];
  /** Epoch seconds of the first packet. */
  startedAt: number;
  duration: number;
  /** Records we could not decode (unknown link type, truncated, non-IP). */
  skipped: number;
}

/** A raw record straight from the file, before protocol decoding. */
export interface RawRecord {
  ts: number;
  linkType: number;
  data: Uint8Array;
  origLen: number;
}
