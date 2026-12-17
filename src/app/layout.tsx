import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = { title: "AURA — Autonomous Unified Recursive Assistant", description: "Next-generation personal AI Operating System. Multi-agent, long-term learning, Unity coding companion." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="antialiased">{children}</body></html>;
}
