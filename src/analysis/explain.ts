import type { FindingKind } from "./types.ts";

/**
 * Plain-English notes for each attack. Owner: Fahad.
 * Shown under a finding when it is selected. A kind with no entry shows nothing.
 */
export interface Explanation {
  what: string;
  defend: string;
}

export const EXPLAIN: Partial<Record<FindingKind, Explanation>> = {
  "host-sweep": {
    what:
      "The attacker is mapping the network. It asks \"who has this address?\" for every IP in the range (ARP or ping) to find which devices are alive. It is usually the first step before an attack.",
    defend:
      "Watch for one device asking about many addresses in a short time. Keep untrusted devices (guests, IoT) on a separate VLAN or Wi-Fi so they cannot see the rest of the network.",
  },
  "port-scan": {
    what:
      "The attacker knocks on many ports of one machine to see which services are open. Half-open SYN scans send a SYN and never finish the handshake, which is quieter than a full connection.",
    defend:
      "Close every service you do not need and firewall the rest. An IDS like Suricata or Zeek can alert on scans, and rate limiting new connections slows them down.",
  },
  "brute-force": {
    what:
      "The attacker tries password after password against a login service, opening a new connection for each guess.",
    defend:
      "Use keys instead of passwords for SSH, turn on MFA, and lock out or slow down repeated failures (fail2ban). Do not expose login services like SSH or RDP to the whole internet.",
  },
  "syn-flood": {
    what:
      "The attacker sends a flood of connection requests and never completes them. The server keeps memory for each half-open connection until it runs out and stops answering real users. This is a denial of service.",
    defend:
      "Turn on SYN cookies, rate limit new connections per source, and put important services behind a firewall or DDoS protection that can absorb the flood.",
  },
  "arp-spoof": {
    what:
      "The attacker tells a device \"I am the gateway\" with fake ARP replies. The victim then sends its traffic to the attacker, who can read or change it before passing it on. This is a man-in-the-middle attack.",
    defend:
      "Enable Dynamic ARP Inspection and DHCP snooping on managed switches, use static ARP entries for critical devices, and use encrypted protocols (HTTPS, SSH, VPN) so intercepted traffic is useless.",
  },
};
