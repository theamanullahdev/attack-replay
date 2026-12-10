export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

export const PROTO_COLOR: Record<string, string> = {
  TCP: "var(--color-tcp)",
  UDP: "var(--color-udp)",
  ARP: "var(--color-arp)",
  ICMP: "var(--color-icmp)",
  ICMPv6: "var(--color-icmp)",
  OTHER: "#94a3b8",
};
