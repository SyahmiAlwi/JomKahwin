import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
    extends React.InputHTMLAttributes<HTMLInputElement> { }

const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, ...props }, ref) => {
        return (
            <input
                type={type}
                className={cn(
                    "flex h-[42px] w-full rounded-[10px] border border-primary/20 bg-[#FFFDF8] px-3 text-base text-foreground file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#A89B7A] focus-visible:outline-none focus-visible:border-[#1A6650] focus-visible:ring-[3px] focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50 transition-[border-color,box-shadow] duration-150",
                    className
                )}
                ref={ref}
                {...props}
            />
        );
    }
);
Input.displayName = "Input";

export { Input };
