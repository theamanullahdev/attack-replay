import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Attack Replay",
  description: "Replay a network capture: device map, moving packets, attacker highlighted, rewind slider.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
