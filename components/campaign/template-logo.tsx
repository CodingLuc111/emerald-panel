import type { TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";

export function TemplateLogo({ id, className }: { id: TemplateId | string; className?: string }) {
  const base = cn("grid place-items-center overflow-hidden rounded-[10px]", className);
  switch (id) {
    case "spotify":
      return (
        <span className={cn(base, "bg-[#1DB954]")}>
          <svg viewBox="0 0 32 32" className="size-[70%]" aria-hidden>
            <circle cx="16" cy="16" r="16" fill="#1DB954" />
            <path d="M8 12.6c5.4-1.8 11.6-1.1 16 1.7" stroke="#07120D" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M9 17.2c4.4-1.5 9.3-.9 13 1.4" stroke="#07120D" strokeWidth="2.3" strokeLinecap="round" fill="none" />
            <path d="M10 21.4c3.4-1.1 7.2-.6 10 1.1" stroke="#07120D" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        </span>
      );
    case "capcut":
      return (
        <span className={cn(base, "bg-[#0B0B0B] ring-1 ring-white/15")}>
          <svg viewBox="0 0 32 32" className="size-[64%]" aria-hidden>
            <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0B0B" />
            <path d="M11 8 L24 16 L11 24 Z" fill="#fff" />
            <path d="M11 8 L11 24 L7 16 Z" fill="#7DF9FF" />
          </svg>
        </span>
      );
    case "fortnite":
      return (
        <span className={cn(base, "bg-[#2F6BFF]")}>
          <svg viewBox="0 0 32 32" className="size-full" aria-hidden>
            <defs>
              <linearGradient id="fn" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#56CCF2" />
                <stop offset="1" stopColor="#2F6BFF" />
              </linearGradient>
            </defs>
            <rect width="32" height="32" fill="url(#fn)" />
            <path d="M12 6h11v5h-6v4h5v5h-5v8h-5z" fill="#fff" />
            <path d="M6 6h4v20H6z" fill="#fff" opacity=".55" />
          </svg>
        </span>
      );
    case "crosshair":
      return (
        <span className={cn(base, "bg-[#140D0A] ring-1 ring-[#F472B6]/30")}>
          <svg viewBox="0 0 32 32" className="size-[72%]" aria-hidden>
            <circle cx="16" cy="16" r="11" stroke="#F472B6" strokeWidth="2" fill="none" />
            <circle cx="16" cy="16" r="4" stroke="#FBBF24" strokeWidth="2" fill="none" />
            <path d="M16 2v6M16 24v6M2 16h6M24 16h6" stroke="#F472B6" strokeWidth="2" />
            <circle cx="16" cy="16" r="1.4" fill="#F472B6" />
          </svg>
        </span>
      );
    case "windows":
      return (
        <span className={cn(base, "bg-[#0C1B2A]")}>
          <svg viewBox="0 0 32 32" className="size-[62%]" aria-hidden>
            <rect x="3" y="3" width="11.5" height="11.5" fill="#38BDF8" />
            <rect x="17.5" y="3" width="11.5" height="11.5" fill="#38BDF8" />
            <rect x="3" y="17.5" width="11.5" height="11.5" fill="#38BDF8" />
            <rect x="17.5" y="17.5" width="11.5" height="11.5" fill="#38BDF8" />
          </svg>
        </span>
      );
    case "equalizer":
      return (
        <span className={cn(base, "bg-[#1B1408] ring-1 ring-[#FBBF24]/30")}>
          <svg viewBox="0 0 32 32" className="size-[64%]" aria-hidden>
            {[
              [6, 12], [12, 22], [18, 8], [24, 17],
            ].map(([x, h]) => (
              <g key={x}>
                <rect x={x} y="5" width="3" height="22" rx="1.5" fill="#FBBF24" opacity=".22" />
                <rect x={x} y={8} width="3" height={h} rx="1.5" fill="#FBBF24" />
              </g>
            ))}
          </svg>
        </span>
      );
    case "gta6":
      return (
        <span className={cn(base, "bg-[#1B0C14] ring-1 ring-[#F87171]/25")}>
          <svg viewBox="0 0 32 32" className="size-full" aria-hidden>
            <rect width="32" height="32" fill="#170A10" />
            <path d="M2 26 L16 4 L30 26 Z" fill="#F87171" opacity=".16" />
            <text x="6" y="22" fontFamily="Arial Black, Arial" fontSize="12" fontWeight="900" fill="#F87171">VI</text>
            <rect x="5" y="23.5" width="13" height="1.5" fill="#FFD1DC" opacity=".75" />
          </svg>
        </span>
      );
    default:
      return <span className={cn(base, "bg-emerald/10")} />;
  }
}
