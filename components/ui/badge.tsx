import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]",
  {
    variants: {
      variant: {
        default: "border-border bg-[#141414] text-muted",
        emerald: "border-emerald/25 bg-emerald/10 text-emerald",
        solid: "border-emerald bg-emerald text-[#04120C]",
        danger: "border-danger/30 bg-danger/10 text-red-400",
        warn: "border-amber-400/30 bg-amber-400/10 text-amber-300",
        blue: "border-blue-400/25 bg-blue-400/10 text-blue-300",
        violet: "border-violet-400/25 bg-violet-400/10 text-violet-300",
        pink: "border-pink-400/25 bg-pink-400/10 text-pink-300",
        outline: "border-border bg-transparent text-faint",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
