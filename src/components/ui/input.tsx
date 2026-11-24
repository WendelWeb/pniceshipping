import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const controlBase = [
  "w-full min-w-0 rounded-[10px] bg-surface text-ink",
  "ring-1 ring-inset ring-line-strong shadow-xs outline-none",
  "transition-[box-shadow,background-color] duration-150",
  "placeholder:text-ink-4",
  "hover:ring-ink-4/60",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
  "disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-3 disabled:ring-line",
  "aria-invalid:ring-2 aria-invalid:ring-red-500",
  // 16px on phones prevents iOS from zooming into the field
  "text-base sm:text-[15px]",
].join(" ");

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Icon rendered inside the field, on the left. */
  leading?: React.ReactNode;
  /** Element rendered inside the field, on the right (unit, button…). */
  trailing?: React.ReactNode;
  inputSize?: "md" | "lg";
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, leading, trailing, inputSize = "md", type = "text", ...props }, ref) => {
    const height = inputSize === "lg" ? "h-13" : "h-11";
    if (!leading && !trailing) {
      return (
        <input
          ref={ref}
          type={type}
          data-slot="input"
          className={cn(controlBase, height, "px-3.5", className)}
          {...props}
        />
      );
    }
    return (
      <div className="relative w-full">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-ink-4 [&_svg]:size-[18px]">
            {leading}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          data-slot="input"
          className={cn(controlBase, height, leading ? "pl-11" : "pl-3.5", trailing ? "pr-12" : "pr-3.5", className)}
          {...props}
        />
        {trailing && (
          <span className="absolute inset-y-0 right-0 flex items-center pr-1.5 text-sm text-ink-3">{trailing}</span>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  leading?: React.ReactNode;
  selectSize?: "sm" | "md" | "lg";
}

/** Native select: best behaviour on phones, styled to match the inputs. */
const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, leading, children, selectSize = "md", ...props }, ref) => {
    const height = selectSize === "lg" ? "h-13" : selectSize === "sm" ? "h-9 text-sm sm:text-sm" : "h-11";
    return (
      <div className="relative w-full">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-ink-4 [&_svg]:size-[18px]">
            {leading}
          </span>
        )}
        <select
          ref={ref}
          className={cn(
            controlBase,
            height,
            "appearance-none truncate pr-10",
            leading ? "pl-11" : "pl-3.5",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-3"
        />
      </div>
    );
  }
);
NativeSelect.displayName = "NativeSelect";

export { Input, NativeSelect };
