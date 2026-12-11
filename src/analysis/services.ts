/**
 * Well-known ports. Owner: Fahad.
 * `login: true` marks services people try to brute force. The detector watches those.
 */
export interface Service {
  port: number;
  name: string;
  login?: boolean;
}

export const SERVICES: Service[] = [
  { port: 21, name: "FTP", login: true },
  { port: 22, name: "SSH", login: true },
  { port: 23, name: "Telnet", login: true },
  { port: 53, name: "DNS" },
  { port: 80, name: "HTTP" },
  { port: 443, name: "HTTPS" },
  { port: 445, name: "SMB", login: true },
  { port: 3389, name: "RDP", login: true },
  { port: 5900, name: "VNC", login: true },
];
