import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold whitespace-nowrap", {
  variants: {
    variant: {
      secondary: "border-transparent bg-secondary text-secondary-foreground",
      outline: "text-foreground",
      green: "border-good text-good",
      amber: "border-warn text-warn",
      red: "border-bad text-bad",
      muted: "border-dashed border-input text-muted-foreground",
      sample: "border-dashed border-warn text-warn",
    },
  },
  defaultVariants: { variant: "secondary" },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
