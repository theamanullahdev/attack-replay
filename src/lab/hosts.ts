/** Our own made-up lab network. No real devices, no personal data. */
export const LAB = {
  gateway: { ip: "192.168.56.1", mac: "02:00:00:00:00:01" },
  laptop: { ip: "192.168.56.10", mac: "02:00:00:00:00:10" },
  phone: { ip: "192.168.56.11", mac: "02:00:00:00:00:11" },
  tv: { ip: "192.168.56.12", mac: "02:00:00:00:00:12" },
  nas: { ip: "192.168.56.20", mac: "02:00:00:00:00:20" },
  attacker: { ip: "192.168.56.66", mac: "02:00:00:00:00:66" },
} as const;

/** Documentation ranges (RFC 5737), so no real internet hosts appear. */
export const INTERNET = ["203.0.113.10", "203.0.113.25", "198.51.100.7"];

export const BROADCAST_MAC = "ff:ff:ff:ff:ff:ff";
export const ZERO_MAC = "00:00:00:00:00:00";
