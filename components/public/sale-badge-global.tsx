"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";

/**
 * Global FOR SALE badge, pinned bottom-right on every page except /login and /register.
 * Rendered once from the root layout so it cannot be pushed off-screen by any page container.
 */
export function SaleBadgeGlobal() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const path = window.location.pathname;
    setReady(!path.startsWith("/login") && !path.startsWith("/register"));
  }, []);
  if (!ready) return null;

  return (
    <Link
      href="/sale"
      aria-label="Buy this project"
      className="fixed bottom-4 right-4 z-[60] flex h-12 items-center gap-2 rounded-full border border-white/15 bg-[#0A0A0A]/95 px-5 text-[13px] font-semibold text-white shadow-[0_12px_40px_rgba(0,0,0,0.8)] backdrop-blur transition-all hover:scale-[1.03] hover:border-white/30 hover:bg-[#141414] active:scale-95"
    >
      <Heart className="size-4" />
      FOR SALE
    </Link>
  );
}
