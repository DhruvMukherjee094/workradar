import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { WorkRadarShell } from "@/components/shell/WorkRadarShell";

export const metadata: Metadata = {
  title: { default: "WorkRadar - Delivery clarity", template: "%s - WorkRadar" },
  description: "A synthetic, evidence-led delivery briefing for product and engineering managers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#141227",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="sr-only z-[100] rounded-control bg-action px-4 py-2 text-action-text focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
        <WorkRadarShell>{children}</WorkRadarShell>
      </body>
    </html>
  );
}
