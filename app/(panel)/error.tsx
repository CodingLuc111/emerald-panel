"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-danger/25 bg-danger/10 text-danger">
          <AlertTriangle className="size-5" />
        </div>
        <h2 className="text-[18px] font-semibold">Something broke on this page</h2>
        <p className="mt-2 text-[12.5px] leading-5 text-muted">
          The request failed before it could render. Try again — the error boundary kept the shell
          alive.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={reset} variant="primary" size="sm">
            <RotateCcw className="size-3.5" /> Retry
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href="/dashboard">Overview</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
