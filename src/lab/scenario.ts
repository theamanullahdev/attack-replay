import { TCP } from "../capture/types.ts";
import { arp, ether, ipv4, tcp, udp, writePcap, type PcapRecord } from "../capture/writer.ts";
import { BROADCAST_MAC, INTERNET, LAB, ZERO_MAC } from "./hosts.ts";

type Host = { ip: string; mac: string };
const T0 = 1_796_000_000; // fixed start so the demo is the same every time

/**
 * A 60 second lab capture:
 * normal home traffic, then an ARP sweep, a SYN port scan on the NAS,
 * an SSH brute force, and finally ARP spoofing of the gateway.
 */
export function buildLabCapture(): Uint8Array {
  const out: PcapRecord[] = [];
  let seed = 1234;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const push = (t: number, data: Uint8Array) => out.push({ ts: T0 + t, data });

  const send = (t: number, from: Host, to: Host, viaMac: string, l4: number[], proto: number) =>
    push(t, ether(from.mac, viaMac, 0x0800, ipv4(from.ip, to.ip, proto, l4)));
  const tcpTo = (t: number, from: Host, to: Host, sport: number, dport: number, flags: number, via = to.mac, len = 0) =>
    send(t, from, to, via, tcp(sport, dport, flags, 1000, 0, len), 6);
  const handshake = (t: number, a: Host, b: Host, sport: number, dport: number, viaA = b.mac, viaB = a.mac) => {
    tcpTo(t, a, b, sport, dport, TCP.SYN, viaA);
    tcpTo(t + 0.01, b, a, dport, sport, TCP.SYN | TCP.ACK, viaB);
    tcpTo(t + 0.02, a, b, sport, dport, TCP.ACK, viaA);
  };

  // Background: browsing, DNS, streaming, file share.
  const { gateway: gw, laptop, phone, tv, nas, attacker } = LAB;
  for (let t = 0; t < 60; t += 0.4 + rand() * 0.6) {
    const who = [laptop, phone, laptop, tv][Math.floor(rand() * 4)];
    const net = { ip: INTERNET[Math.floor(rand() * INTERNET.length)], mac: gw.mac };
    const spoofed = t > 47 && who === laptop; // after the spoof, laptop traffic goes to the attacker
    const via = spoofed ? attacker.mac : gw.mac;
    send(t, who, gw, gw.mac, udp(40000 + Math.floor(rand() * 2000), 53, 32), 17);
    tcpTo(t + 0.05, who, net, 50000 + Math.floor(rand() * 9000), 443, TCP.ACK | TCP.PSH, via, 400);
    tcpTo(t + 0.09, net, who, 443, 50000, TCP.ACK, gw.mac, 1200);
    if (rand() < 0.3) tcpTo(t + 0.2, laptop, nas, 51000, 445, TCP.ACK | TCP.PSH, nas.mac, 800);
  }

  // 10s: ARP sweep of the subnet.
  for (let i = 1; i <= 40; i++) {
    const target = `192.168.56.${i}`;
    push(10 + i * 0.08, ether(attacker.mac, BROADCAST_MAC, 0x0806, arp(1, attacker.mac, attacker.ip, ZERO_MAC, target)));
  }

  // 18s: SYN scan of the NAS. Open ports answer SYN/ACK, closed ones RST.
  const open = new Set([22, 80, 445]);
  for (let port = 1; port <= 300; port++) {
    const t = 18 + port * 0.02;
    tcpTo(t, attacker, nas, 61000, port, TCP.SYN);
    tcpTo(t + 0.005, nas, attacker, port, 61000, open.has(port) ? TCP.SYN | TCP.ACK : TCP.RST | TCP.ACK);
  }

  // 28s: SSH brute force, one short connection per password guess.
  for (let k = 0; k < 45; k++) {
    const t = 28 + k * 0.25;
    handshake(t, attacker, nas, 62000 + k, 22);
    tcpTo(t + 0.05, attacker, nas, 62000 + k, 22, TCP.ACK | TCP.PSH, nas.mac, 64);
    tcpTo(t + 0.1, nas, attacker, 22, 62000 + k, TCP.FIN | TCP.ACK);
  }

  // 45s: ARP spoof. The attacker keeps telling the laptop "I am the gateway".
  for (let k = 0; k < 15; k++) {
    push(45 + k, ether(attacker.mac, laptop.mac, 0x0806, arp(2, attacker.mac, gw.ip, laptop.mac, laptop.ip)));
  }
  push(2, ether(gw.mac, laptop.mac, 0x0806, arp(2, gw.mac, gw.ip, laptop.mac, laptop.ip)));

  out.sort((a, b) => a.ts - b.ts);
  return writePcap(out);
}
