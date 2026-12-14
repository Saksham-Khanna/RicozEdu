import { useId, useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "../../utils/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

function smoothPath(pts: number[][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

interface AreaProps {
  data: number[];
  color?: string;
  fill?: boolean;
  delay?: number;
  strokeWidth?: number;
  min?: number;
  max?: number;
  className?: string;
}

/** Responsive area / line chart. Line is revealed with a clip-path wipe and morphs when data changes. */
export function AreaChart({
  data,
  color = "#A51C48",
  fill = true,
  delay = 0,
  strokeWidth = 2,
  min,
  max,
  className,
}: AreaProps) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "-30px" });
  const W = 300;
  const H = 100;
  const pad = 8;
  const lo = min ?? Math.min(...data);
  const hi = max ?? Math.max(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * W, H - pad - ((v - lo) / (hi - lo || 1)) * (H - pad * 2)]);
  const line = smoothPath(pts);
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn("h-full w-full overflow-visible", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.3" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`c${uid}`}>
          <motion.rect
            x="-4"
            y="-10"
            height={H + 20}
            initial={{ width: 0 }}
            animate={{ width: inView ? W + 8 : 0 }}
            transition={{ duration: 1.3, delay, ease: EASE }}
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${uid})`}>
        {fill && <motion.path fill={`url(#g${uid})`} initial={{ d: area }} animate={{ d: area }} transition={{ duration: 0.7, ease: EASE }} />}
        <motion.path
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{ vectorEffect: "non-scaling-stroke" }}
          initial={{ d: line }}
          animate={{ d: line }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      </g>
    </svg>
  );
}

interface BarsProps {
  data: number[];
  color?: string;
  muted?: string;
  highlight?: number;
  delay?: number;
  className?: string;
  labels?: string[];
}

export function Bars({ data, color = "#A51C48", muted = "#E9D5DC", highlight, delay = 0, className, labels }: BarsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-30px" });
  return (
    <div ref={ref} className={cn("flex h-full items-end gap-1.5", className)} aria-hidden>
      {data.map((v, i) => (
        <div key={i} className="flex h-full flex-1 flex-col justify-end gap-1">
          <motion.div
            className="w-full rounded-t-[5px]"
            style={{ background: highlight === undefined || highlight === i ? color : muted }}
            initial={{ height: 0 }}
            animate={{ height: inView ? `${v}%` : 0 }}
            transition={{ duration: 0.9, delay: delay + i * 0.06, ease: EASE }}
          />
          {labels && <span className="text-center text-[0.55rem] text-ink/40">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

interface DonutProps {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  delay?: number;
  children?: ReactNode;
  className?: string;
}

export function Donut({
  value,
  size = 72,
  stroke = 8,
  color = "#A51C48",
  track = "#F1E6EA",
  delay = 0,
  children,
  className,
}: DonutProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const r = (size - stroke) / 2;
  return (
    <div ref={ref} className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: inView ? value / 100 : 0 }}
          transition={{ duration: 1.2, delay, ease: EASE }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  );
}

/** Horizontal progress bar with animated fill. */
export function ProgressBar({
  value,
  color = "linear-gradient(90deg,#A51C48,#720D2C)",
  delay = 0,
  className,
}: {
  value: number;
  color?: string;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className={cn("h-1.5 w-full overflow-hidden rounded-full bg-burgundy/10", className)}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: inView ? `${value}%` : 0 }}
        transition={{ duration: 1, delay, ease: EASE }}
      />
    </div>
  );
}
