import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${BRAND} · Control Panel`, template: `%s · ${BRAND}` },
  description: "Session logs, build studio, campaigns and live remote control in one panel.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${mono.variable} grain min-h-screen font-sans`}>
        <TooltipProvider delayDuration={250}>
          {children}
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
