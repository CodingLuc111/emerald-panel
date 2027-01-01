import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BRAND } from "@/lib/brand";
import { SaleBadgeGlobal } from "@/components/public/sale-badge-global";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${BRAND} · Control Panel`, template: `%s · ${BRAND}` },
  description: "Session logs, build studio, campaigns and live remote control in one panel.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${sans.variable} ${mono.variable} min-h-screen font-sans`}>
        <TooltipProvider delayDuration={250}>
          {children}
          <SaleBadgeGlobal />
          <Toaster
            theme="dark"
            position="bottom-right"
            closeButton
            toastOptions={{
              style: {
                background: "#111614",
                border: "1px solid #1E2A24",
                color: "#E9F1ED",
                borderRadius: "10px",
              },
            }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
