import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55",
    {
        variants: {
            variant: {
                primary: "bg-primary text-primary-foreground hover:bg-[#B4687D]",
                default: "bg-primary text-primary-foreground hover:bg-[#B4687D]",
                secondary: "bg-secondary text-secondary-foreground hover:bg-[#EBCFC7]",
                outline: "border border-primary/25 text-primary bg-[#FFFFFF] hover:bg-[#FBEDEF]",
                ghost: "text-foreground hover:bg-primary/[0.06]",
                green: "bg-accent text-accent-foreground hover:bg-[#C3D3BE]",
            },
            size: {
                sm: "h-8 px-3 text-[13px]",
                md: "h-10 px-4 text-sm",
                lg: "h-12 px-6 text-[15px]",
                icon: "h-9 w-9",
            },
        },
        defaultVariants: {
            variant: "primary",
            size: "md",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, isLoading, children, ...props }, ref) => {
        const Comp = asChild ? Slot : "button";
        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                {...props}
            >
                {isLoading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : null}
                {children}
            </Comp>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
