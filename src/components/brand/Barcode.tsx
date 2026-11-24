import { useMemo } from "react";
import { motion } from "framer-motion";
import { encodeCode39 } from "@/lib/code39";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/motion";

interface BarcodeProps {
  value: string;
  className?: string;
  /** Reveal the bars left to right, like a label coming out of a printer. */
  print?: boolean;
  delay?: number;
}

/** Scannable Code 39 barcode rendered as SVG. */
export function Barcode({ value, className, print = false, delay = 0 }: BarcodeProps) {
  const { bars, width } = useMemo(() => encodeCode39(value), [value]);
  return (
    <motion.svg
      viewBox={`0 0 ${width} 40`}
      preserveAspectRatio="none"
      className={cn("block h-11 w-full text-ink", className)}
      role="img"
      aria-label={`Code-barres ${value}`}
      initial={print ? { clipPath: "inset(0 100% 0 0)" } : false}
      whileInView={{ clipPath: "inset(0 0% 0 0)" }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.9, ease: EASE_OUT, delay }}
    >
      {bars.map((bar, i) => (
        <rect key={i} x={bar.x} y={0} width={bar.width} height={40} fill="currentColor" />
      ))}
    </motion.svg>
  );
}
