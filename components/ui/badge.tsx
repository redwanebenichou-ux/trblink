import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary-50 text-primary-700",
        success: "bg-success-light text-success",
        danger: "bg-danger-light text-danger",
        warning: "bg-warning-light text-warning",
        info: "bg-info-light text-info",
        muted: "bg-muted-background text-muted",
        accent: "bg-accent-light text-accent-dark",
        outline: "border border-slate-200 text-muted bg-white",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };