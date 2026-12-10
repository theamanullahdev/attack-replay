import type { RawRecord } from "./types.ts";

const PCAPNG_SHB = 0x0a0d0d0a;

/** Read a classic pcap or a pcapng file into raw records. */
export function readRecords(buf: ArrayBuffer): RawRecord[] {
  if (buf.byteLength < 24) throw new Error("File is too small to be a capture.");
  const first = new DataView(buf).getUint32(0, false);
  return first === PCAPNG_SHB ? readPcapng(buf) : readPcap(buf);
}

function readPcap(buf: ArrayBuffer): RawRecord[] {
  const v = new DataView(buf);
  const magic = v.getUint32(0, true);
  const formats: Record<number, [boolean, number]> = {
    0xa1b2c3d4: [true, 1e6],
    0xa1b23c4d: [true, 1e9],
    0xd4c3b2a1: [false, 1e6],
    0x4d3cb2a1: [false, 1e9],
  };
  const format = formats[magic];
  if (!format) throw new Error("Not a pcap or pcapng file.");
  const [le, perSecond] = format;
  const linkType = v.getUint32(20, le) & 0x0fffffff;

  const out: RawRecord[] = [];
  let off = 24;
  while (off + 16 <= buf.byteLength) {
    const sec = v.getUint32(off, le);
    const frac = v.getUint32(off + 4, le);
    const incl = v.getUint32(off + 8, le);
    const orig = v.getUint32(off + 12, le);
    off += 16;
    if (off + incl > buf.byteLength) break;
    out.push({ ts: sec + frac / perSecond, linkType, data: new Uint8Array(buf, off, incl), origLen: orig });
    off += incl;
  }
  return out;
}

interface Iface {
  linkType: number;
  unit: number;
}

function readPcapng(buf: ArrayBuffer): RawRecord[] {
  const v = new DataView(buf);
  const out: RawRecord[] = [];
  let ifaces: Iface[] = [];
  let le = true;
  let lastTs = 0;
  let off = 0;

  while (off + 12 <= buf.byteLength) {
    if (v.getUint32(off, false) === PCAPNG_SHB) {
      le = v.getUint32(off + 8, true) === 0x1a2b3c4d;
      ifaces = [];
    }
    const type = v.getUint32(off, le);
    const len = v.getUint32(off + 4, le);
    if (len < 12 || off + len > buf.byteLength) break;

    if (type === 1) {
      ifaces.push({ linkType: v.getUint16(off + 8, le), unit: tsUnit(v, off + 16, off + len - 4, le) });
    } else if (type === 6 && len >= 32) {
      const iface = ifaces[v.getUint32(off + 8, le)] ?? { linkType: 1, unit: 1e-6 };
      const raw = v.getUint32(off + 12, le) * 2 ** 32 + v.getUint32(off + 16, le);
      const cap = Math.min(v.getUint32(off + 20, le), len - 32);
      lastTs = raw * iface.unit;
      out.push({ ts: lastTs, linkType: iface.linkType, data: new Uint8Array(buf, off + 28, cap), origLen: v.getUint32(off + 24, le) });
    } else if (type === 3 && len >= 16) {
      const orig = v.getUint32(off + 8, le);
      const cap = Math.min(orig, len - 16);
      out.push({ ts: lastTs, linkType: ifaces[0]?.linkType ?? 1, data: new Uint8Array(buf, off + 12, cap), origLen: orig });
    }
    off += len;
  }
  return out;
}

/** if_tsresol option (code 9). Default is microseconds. */
function tsUnit(v: DataView, start: number, end: number, le: boolean): number {
  let off = start;
  while (off + 4 <= end) {
    const code = v.getUint16(off, le);
    const len = v.getUint16(off + 2, le);
    if (code === 0) break;
    if (code === 9 && len >= 1) {
      const b = v.getUint8(off + 4);
      return b & 0x80 ? 2 ** -(b & 0x7f) : 10 ** -b;
    }
    off += 4 + Math.ceil(len / 4) * 4;
  }
  return 1e-6;
}
