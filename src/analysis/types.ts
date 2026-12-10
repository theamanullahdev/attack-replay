export type DeviceKind = "gateway" | "host" | "internet" | "broadcast";

export interface Device {
  id: string;
  label: string;
  kind: DeviceKind;
  ips: string[];
  macs: string[];
  packets: number;
}

export interface Edge {
  a: string;
  b: string;
  packets: number;
}

export type FindingKind = "port-scan" | "host-sweep" | "brute-force" | "syn-flood" | "arp-spoof";

export interface Finding {
  id: string;
  kind: FindingKind;
  title: string;
  detail: string;
  /** Device id of the attacker. */
  attacker: string;
  victims: string[];
  start: number;
  end: number;
  /** Frame indices that make up the evidence (capped). */
  frames: number[];
}

export interface Analysis {
  devices: Device[];
  edges: Edge[];
  /** Device id for each frame's source and destination, by frame index. */
  nodeOf: { src: string; dst: string }[];
  findings: Finding[];
  attackers: Set<string>;
}
