import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  href,
  className,
  compact,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: string;
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 text-center",
        compact ? "py-10" : "py-20",
        className,
      )}
    >
      <div className="mb-4 grid size-12 place-items-center rounded-xl border border-border bg-[#0E1411] text-muted">
        <Icon className="size-5" strokeWidth={1.7} />
      </div>
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12px] leading-5 text-muted">{description}</p>
      {action && href ? (
        <Button asChild variant="primary" size="sm" className="mt-5">
          <Link href={href}>{action}</Link>
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
