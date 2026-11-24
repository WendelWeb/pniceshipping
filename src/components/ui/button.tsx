import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap select-none",
    "font-semibold tracking-[-0.005em] transition-[background-color,color,border-color,box-shadow,transform,opacity]",
    "duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] active:duration-75",
    "disabled:pointer-events-none disabled:opacity-45 aria-busy:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-brand-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(3_36_22/0.35)] hover:bg-brand-700",
        secondary:
          "bg-surface text-ink ring-1 ring-inset ring-line-strong shadow-xs hover:bg-sunken/70 hover:ring-ink-4/50",
        soft: "bg-brand-50 text-brand-800 hover:bg-brand-100",
        ghost: "text-ink-2 hover:bg-ink/[0.05] hover:text-ink",
        spark:
          "bg-spark-500 text-brand-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(107_51_24/0.3)] hover:bg-spark-400",
        inverse: "bg-white text-night hover:bg-brand-50",
        "on-dark": "bg-white/10 text-white ring-1 ring-inset ring-white/15 hover:bg-white/15",
        danger:
          "bg-red-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_1px_2px_rgb(127_29_29/0.35)] hover:bg-red-700",
        "danger-soft": "bg-red-50 text-red-700 hover:bg-red-100",
        link: "h-auto rounded-sm px-0 text-brand-700 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700",
      },
      size: {
        xs: "h-8 rounded-[8px] px-2.5 text-[13px] [&_svg]:size-3.5",
        sm: "h-9 rounded-[9px] px-3 text-sm [&_svg]:size-4",
        md: "h-11 rounded-[10px] px-4 text-[15px] [&_svg]:size-[18px]",
        lg: "h-13 rounded-[12px] px-6 text-base [&_svg]:size-5",
        icon: "size-10 rounded-[10px] [&_svg]:size-[18px]",
        "icon-sm": "size-8 rounded-[8px] [&_svg]:size-4",
      },
      block: {
        true: "w-full",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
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
  loading?: boolean;
  /** Text shown next to the spinner while loading. Defaults to children. */
  loadingText?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, block, asChild = false, loading = false, loadingText, children, disabled, type, ...props },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, block }), className)}
        aria-busy={loading || undefined}
        disabled={asChild ? undefined : disabled || loading}
        type={asChild ? undefined : type ?? "button"}
        {...props}
      >
        {loading ? (
          <>
            <Spinner />
            <span>{loadingText ?? children}</span>
          </>
        ) : (
          <Slottable>{children}</Slottable>
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export { Button, buttonVariants };
