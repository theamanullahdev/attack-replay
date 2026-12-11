# Attack Replay

Drop in a network capture and watch the attack happen again: every device, every packet, the attacker highlighted, and a timeline you can scrub and rewind.

Built for HACKRISE'26.

**Try it:** https://attack-replay.vercel.app (tap "Replay the lab attack")

## What it does

- Reads .pcap and .pcapng in the browser. Nothing is uploaded.
- Decodes Ethernet, VLAN, Linux cooked, IPv4, IPv6, ARP, TCP, UDP, ICMP.
- Builds a device map: local hosts, gateway, Internet, broadcast.
- Finds network sweeps, port scans, login brute force, SYN floods and ARP spoofing.
- Replays it all with moving packets and a full-width timeline.

## Data

The built-in demo is a made-up lab network generated in code (`src/lab/`). We only use our own lab traffic or public samples. Real captures are never committed (`.gitignore` blocks them).

## Run

```bash
npm install
npm run dev
```

```bash
npm test
```

## Code map

```
src/capture/     pcap and pcapng reader, protocol decoder, pcap writer
src/analysis/    devices, attack detectors, map layout
src/lab/         synthetic lab capture for the demo
src/components/  drop zone, device map, timeline, findings, wire log
src/hooks/       usePlayback: the replay clock
```
