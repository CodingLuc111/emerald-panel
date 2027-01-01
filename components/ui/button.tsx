import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-input text-[13px] font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-[#ededed] text-black hover:bg-white active:bg-[#d8d8d8]",
        secondary: "border border-border bg-[#101011] text-ink hover:border-[#3a3a3a] hover:bg-hover",
        ghost: "text-muted hover:bg-hover hover:text-ink",
        outline: "border border-white/15 bg-white/[0.04] text-ink hover:border-white/25 hover:bg-white/[0.08]",
        danger:
          "bg-danger text-white hover:bg-red-400 active:bg-red-600 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset]",
        "danger-ghost": "text-danger border border-danger/25 bg-danger/[0.06] hover:bg-danger/10",
        link: "h-auto p-0 text-ink underline-offset-2 hover:underline",
      },
      size: {
        sm: "h-8 px-2.5 text-[12px]",
        md: "h-10 px-4",
        lg: "h-11 px-5 text-[13.5px]",
        icon: "size-8 p-0",
        "icon-sm": "size-7 p-0",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? <Loader2 className="animate-spin" /> : null}
        {asChild ? <Slottable>{children}</Slottable> : children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
