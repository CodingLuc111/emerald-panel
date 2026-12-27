"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Accordion({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("divide-y divide-border/60", className)}>{children}</div>;
}
