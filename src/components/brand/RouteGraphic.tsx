import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/motion";

/**
 * MIA → CAP / PAP. Airports are placed from their real coordinates
 * (simple equirectangular projection), arcs drawn as flight paths.
 */
const MIA = { x: 70, y: 70 };
const CAP = { x: 470, y: 318 };
const PAP = { x: 458, y: 384 };

interface RouteGraphicProps {
  className?: string;
  tone?: "light" | "dark";
  animate?: boolean;
}

export function RouteGraphic({ className, tone = "light", animate = true }: RouteGraphicProps) {
  const dark = tone === "dark";
  const ink = dark ? "#ffffff" : "var(--color-ink)";
  const sub = dark ? "rgb(255 255 255 / 0.6)" : "var(--color-ink-3)";
  const grid = dark ? "rgb(255 255 255 / 0.07)" : "var(--color-line)";
  const draw = (delay: number) =>
    animate
      ? {
          initial: { pathLength: 0 },
          whileInView: { pathLength: 1 },
          viewport: { once: true, amount: 0.4 },
          transition: { duration: 1.4, ease: EASE_OUT, delay },
        }
      : {};

  return (
    <svg viewBox="0 0 560 440" className={cn("block h-auto w-full", className)} role="img" aria-label="Itinéraire Miami vers Cap-Haïtien et Port-au-Prince">
      {/* latitude / longitude grid */}
      {Array.from({ length: 6 }).map((_, i) => (
        <line key={`h${i}`} x1="0" x2="560" y1={40 + i * 72} y2={40 + i * 72} stroke={grid} strokeWidth="1" />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={`v${i}`} y1="0" y2="440" x1={30 + i * 72} x2={30 + i * 72} stroke={grid} strokeWidth="1" />
      ))}

      {/* flight paths */}
      <motion.path
        d={`M${MIA.x} ${MIA.y} Q 360 70 ${CAP.x} ${CAP.y}`}
        fill="none"
        stroke="var(--color-spark-500)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 9"
        {...draw(0.2)}
      />
      <motion.path
        d={`M${MIA.x} ${MIA.y} Q 250 150 ${PAP.x} ${PAP.y}`}
        fill="none"
        stroke={dark ? "var(--color-brand-300)" : "var(--color-brand-600)"}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 9"
        {...draw(0.45)}
      />

      {/* airports */}
      {[
        { p: MIA, code: "MIA", city: "Miami", anchor: "start" as const, dx: 18, dy: 6 },
        { p: CAP, code: "CAP", city: "Cap-Haïtien", anchor: "end" as const, dx: -18, dy: -6 },
        { p: PAP, code: "PAP", city: "Port-au-Prince", anchor: "end" as const, dx: -18, dy: 18 },
      ].map(({ p, code, city, anchor, dx, dy }) => (
        <g key={code}>
          <circle cx={p.x} cy={p.y} r="11" fill={dark ? "rgb(255 255 255 / 0.08)" : "var(--color-brand-50)"} />
          <circle cx={p.x} cy={p.y} r="5" fill={code === "MIA" ? "var(--color-spark-500)" : dark ? "var(--color-brand-300)" : "var(--color-brand-600)"} />
          <text x={p.x + dx} y={p.y + dy} textAnchor={anchor} fill={ink} style={{ font: "800 22px var(--font-sans)", letterSpacing: "-0.02em" }}>
            {code}
          </text>
          <text x={p.x + dx} y={p.y + dy + 18} textAnchor={anchor} fill={sub} style={{ font: "500 13px var(--font-sans)" }}>
            {city}
          </text>
        </g>
      ))}
    </svg>
  );
}
