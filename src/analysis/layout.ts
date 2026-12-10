import type { Device } from "./types.ts";

export const VIEW = { width: 900, height: 600 };

/** Gateway in the middle, Internet on top, Broadcast at the bottom, hosts in a ring. */
export function layoutDevices(devices: Device[]): Map<string, { x: number; y: number }> {
  const pos = new Map<string, { x: number; y: number }>();
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2;
  const hosts = devices.filter((d) => d.kind === "host");

  for (const d of devices) {
    if (d.kind === "gateway") pos.set(d.id, { x: cx, y: cy });
    if (d.kind === "internet") pos.set(d.id, { x: cx, y: 50 });
    if (d.kind === "broadcast") pos.set(d.id, { x: cx, y: VIEW.height - 40 });
  }
  // Hosts on an ellipse, leaving gaps at the top and bottom for Internet and Broadcast.
  const span = Math.PI * 1.6;
  hosts.forEach((d, i) => {
    const a = hosts.length === 1 ? 0 : -Math.PI * 0.3 + (span / (hosts.length - 1)) * i;
    pos.set(d.id, { x: cx + Math.cos(a) * 330, y: cy + Math.sin(a) * 210 });
  });
  return pos;
}
