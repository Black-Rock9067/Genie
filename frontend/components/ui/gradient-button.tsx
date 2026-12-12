import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Animated gradient CTA button. Visual effect adapted from a 21st.dev gradient button,
// re-coloured to Genie's violet brand. The animation lives in app/globals.css (.gradient-button).
const gradientButtonVariants = cva(
  "gradient-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      size: {
        default: "h-11 px-6 text-sm",
        lg: "h-12 px-8 text-base",
      },
    },
    defaultVariants: { size: "default" },
  }
);

export interface GradientButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof gradientButtonVariants> {
  asChild?: boolean;
}

const GradientButton = React.forwardRef<HTMLButtonElement, GradientButtonProps>(
  ({ className, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(gradientButtonVariants({ size }), className)} {...props} />;
  }
);
GradientButton.displayName = "GradientButton";

export { GradientButton, gradientButtonVariants };
