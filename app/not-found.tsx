import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid size-12 place-items-center rounded-xl border border-border bg-card text-emerald">
          <Compass className="size-5" />
        </div>
        <h1 className="text-[26px] font-bold tracking-tight">Page not found</h1>
        <p className="mt-2 text-[12.5px] leading-5 text-muted">
          This campaign may have been deleted, or the path is wrong. Check the slug in your panel.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            href="/"
            className="flex h-9 items-center rounded-lg bg-emerald px-3.5 text-[11.5px] font-semibold text-[#04120C]"
          >
            Home
          </Link>
          <Link
            href="/dashboard"
            className="flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-[11.5px] text-muted"
          >
            Panel
          </Link>
        </div>
      </div>
    </div>
  );
}
