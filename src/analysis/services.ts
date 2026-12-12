/**
 * Well-known ports. Owner: Fahad.
 * `login: true` marks services people try to brute force. The detector watches those.
 * Port numbers follow the IANA registry.
 */
export interface Service {
  port: number;
  name: string;
  login?: boolean;
}

export const SERVICES: Service[] = [
  // Remote access: the usual brute-force targets
  { port: 22, name: "SSH", login: true },
  { port: 23, name: "Telnet", login: true },
  { port: 3389, name: "RDP", login: true },
  { port: 5900, name: "VNC", login: true },
  { port: 5985, name: "WinRM", login: true },
  { port: 5986, name: "WinRM-TLS", login: true },

  // File sharing
  { port: 20, name: "FTP-data" },
  { port: 21, name: "FTP", login: true },
  { port: 139, name: "NetBIOS", login: true },
  { port: 445, name: "SMB", login: true },
  { port: 2049, name: "NFS" },

  // Mail
  { port: 25, name: "SMTP" },
  { port: 110, name: "POP3", login: true },
  { port: 143, name: "IMAP", login: true },
  { port: 465, name: "SMTPS" },
  { port: 587, name: "Submission", login: true },
  { port: 993, name: "IMAPS", login: true },
  { port: 995, name: "POP3S", login: true },

  // Databases: should never be open to the internet
  { port: 1433, name: "MSSQL", login: true },
  { port: 3306, name: "MySQL", login: true },
  { port: 5432, name: "PostgreSQL", login: true },
  { port: 6379, name: "Redis", login: true },
  { port: 27017, name: "MongoDB", login: true },

  // Directory and auth
  { port: 88, name: "Kerberos" },
  { port: 389, name: "LDAP", login: true },
  { port: 636, name: "LDAPS", login: true },

  // Everyday network services
  { port: 53, name: "DNS" },
  { port: 67, name: "DHCP" },
  { port: 68, name: "DHCP" },
  { port: 123, name: "NTP" },
  { port: 161, name: "SNMP" },
  { port: 80, name: "HTTP" },
  { port: 443, name: "HTTPS" },
  { port: 8080, name: "HTTP-alt" },
  { port: 8443, name: "HTTPS-alt" },
  { port: 1883, name: "MQTT" },
  { port: 5353, name: "mDNS" },
];
