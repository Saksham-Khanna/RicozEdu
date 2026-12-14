import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import MiniDashboard from "../components/mockups/MiniDashboard";
import { BRAND } from "../config/site";
import { cn } from "../utils/cn";

const W = 1100;
const H = 680;
const CX = 550;
const CY = 340;
const DASH = { x: 350, y: 205, w: 400, h: 270 };

interface NodeDef {
  id: string;
  label: string;
  sub: string;
  icon: LucideIcon;
  cx: number;
  cy: number;
  path: string;
  end: [number, number];
  reverse?: boolean;
}

// Node cards are 190×68; paths run from each card's inner edge to the dashboard edge.
const NODES: NodeDef[] = [
  { id: "students", label: "Students", sub: "Profiles & enrolment", icon: Users, cx: 150, cy: 105, path: "M245 105 C 320 105, 290 255, 350 255", end: [350, 255] },
  { id: "teachers", label: "Teachers", sub: "Staff & workload", icon: GraduationCap, cx: 90, cy: 340, path: "M185 340 C 250 340, 290 340, 350 340", end: [350, 340], reverse: true },
  { id: "attendance", label: "Attendance", sub: "Daily records", icon: CalendarCheck, cx: 150, cy: 575, path: "M245 575 C 320 575, 290 425, 350 425", end: [350, 425] },
  { id: "courses", label: "Courses", sub: "Curriculum & departments", icon: BookOpen, cx: 950, cy: 105, path: "M855 105 C 780 105, 810 255, 750 255", end: [750, 255], reverse: true },
  { id: "exams", label: "Examinations", sub: "Results & grades", icon: FileCheck2, cx: 1010, cy: 340, path: "M915 340 C 850 340, 810 340, 750 340", end: [750, 340] },
  { id: "assignments", label: "Assignments", sub: "Work & submissions", icon: ClipboardList, cx: 950, cy: 575, path: "M855 575 C 780 575, 810 425, 750 425", end: [750, 425], reverse: true },
  { id: "reports", label: "Reports", sub: "Insights & analytics", icon: BarChart3, cx: 550, cy: 625, path: "M550 591 L550 475", end: [550, 475] },
];

/* ------------------------------ Desktop stage ------------------------------ */
function Stage() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      if (w > 0) setScale(Math.min(1, w / W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduce) return;
    const t = window.setTimeout(() => setReady(true), 1900);
    return () => window.clearTimeout(t);
  }, [inView, reduce]);

  return (
    <div ref={wrapRef} className="relative mx-auto hidden w-full max-w-[1100px] lg:block" style={{ height: H * scale }}>
      <div
        className="absolute top-0 left-0"
        style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        {/* glow behind hub */}
        <div
          className="animate-pulse-soft absolute rounded-full"
          style={{
            left: CX - 330,
            top: CY - 230,
            width: 660,
            height: 460,
            background:
              "radial-gradient(closest-side, rgba(213,165,59,0.28), rgba(165,28,72,0.22) 55%, transparent 100%)",
            filter: "blur(30px)",
          }}
        />

        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="absolute inset-0" aria-hidden>
          <defs>
            <linearGradient id="eco-line" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#D5A53B" stopOpacity="0.9" />
              <stop offset="1" stopColor="#F4E6BF" stopOpacity="0.5" />
            </linearGradient>
          </defs>

          {/* orbit rings */}
          <g className="animate-spin-slow" style={{ transformOrigin: `${CX}px ${CY}px` }}>
            <circle cx={CX} cy={CY} r="300" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 10" />
            <circle cx={CX + 300} cy={CY} r="4.5" fill="#D5A53B" />
            <circle cx={CX - 212} cy={CY - 212} r="3" fill="#F4E6BF" />
          </g>
          <g className="animate-spin-slower-rev" style={{ transformOrigin: `${CX}px ${CY}px` }}>
            <circle cx={CX} cy={CY} r="238" fill="none" stroke="rgba(255,255,255,0.08)" />
            <circle cx={CX - 238} cy={CY} r="3.5" fill="#F4E6BF" />
          </g>

          {NODES.map((n, i) => {
            const active = hover === n.id;
            return (
              <g key={n.id}>
                <motion.path
                  d={n.path}
                  fill="none"
                  stroke="#D5A53B"
                  strokeWidth="6"
                  strokeLinecap="round"
                  style={{ filter: "blur(6px)" }}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: inView ? 1 : 0, opacity: active ? 0.7 : inView ? 0.16 : 0 }}
                  transition={{ pathLength: { duration: 1.3, delay: 0.5 + i * 0.12 }, opacity: { duration: 0.4 } }}
                />
                <motion.path
                  d={n.path}
                  fill="none"
                  stroke={active ? "#F4E6BF" : "url(#eco-line)"}
                  strokeWidth={active ? 2.6 : 1.6}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: inView ? 1 : 0 }}
                  transition={{ duration: 1.3, delay: 0.5 + i * 0.12, ease: "easeInOut" }}
                />
                {/* endpoint on dashboard edge */}
                <motion.circle
                  cx={n.end[0]}
                  cy={n.end[1]}
                  r="4.5"
                  fill="#D5A53B"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: inView ? 1 : 0, opacity: inView ? 1 : 0 }}
                  transition={{ delay: 1.4 + i * 0.1, type: "spring" }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                />
                {ready && (
                  <>
                    {[0, 1].map((k) => (
                      <g key={k}>
                        <circle r="9" fill="#D5A53B" opacity="0.22" />
                        <circle r="3.6" fill="#FFF4D6" />
                        <animateMotion
                          dur={`${3.4 + (i % 3) * 0.5}s`}
                          begin={`-${((i * 0.45 + k * 1.7) % 3.4).toFixed(2)}s`}
                          repeatCount="indefinite"
                          path={n.path}
                          {...((k === 1) !== !!n.reverse
                            ? { keyPoints: "1;0", keyTimes: "0;1", calcMode: "linear" }
                            : {})}
                        />
                      </g>
                    ))}
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* top tagline chip */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : -10 }}
          transition={{ delay: 0.3, duration: 0.7 }}
          className="absolute left-1/2 -translate-x-1/2"
          style={{ top: 40 }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold-soft backdrop-blur">
            <Sparkles className="h-4 w-4 text-gold" /> {BRAND.slogan}
          </span>
        </motion.div>

        {/* hub dashboard */}
        <motion.div
          className="absolute"
          style={{ left: DASH.x, top: DASH.y, width: DASH.w, height: DASH.h }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: inView ? 1 : 0, scale: inView ? 1 : 0.85 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="h-full w-full rounded-2xl ring-1 ring-gold/40 ring-offset-4 ring-offset-transparent">
            <MiniDashboard className="h-full w-full" />
          </div>
        </motion.div>

        {/* nodes */}
        {NODES.map((n, i) => {
          const active = hover === n.id;
          return (
            <motion.div
              key={n.id}
              className="absolute"
              style={{ left: n.cx - 95, top: n.cy - 34, width: 190, height: 68 }}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: inView ? 1 : 0, scale: inView ? 1 : 0.7 }}
              transition={{ delay: 0.25 + i * 0.12, type: "spring", stiffness: 160, damping: 16 }}
              onHoverStart={() => setHover(n.id)}
              onHoverEnd={() => setHover(null)}
              whileHover={{ scale: 1.07 }}
            >
              <div
                className="animate-float h-full w-full"
                style={{ animationDuration: `${6 + (i % 4)}s`, animationDelay: `${-i * 1.1}s` }}
              >
                <div
                  className={cn(
                    "flex h-full w-full items-center gap-3 rounded-2xl border px-4 backdrop-blur-md transition-all duration-300",
                    active
                      ? "border-gold bg-white/20 shadow-[0_0_40px_-4px_rgba(213,165,59,0.6)]"
                      : "border-white/15 bg-white/[0.08] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)]",
                  )}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#efc96f] to-gold text-burgundy-deep shadow-lg shadow-gold/20">
                    <n.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block text-[0.95rem] leading-tight font-semibold text-white">{n.label}</span>
                    <span className="block truncate text-[0.7rem] text-white/55">{n.sub}</span>
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* --------------------------- Mobile / tablet layout --------------------------- */
function StackedEcosystem() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className="lg:hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={inView ? { opacity: 1, scale: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-md"
      >
        <div className="animate-pulse-soft absolute -inset-6 -z-10 rounded-full bg-gradient-to-br from-gold/30 to-maroon/30 blur-3xl" />
        <MiniDashboard />
      </motion.div>

      {/* animated connector */}
      <div className="relative mx-auto h-14 w-px">
        <motion.span
          className="absolute inset-0 origin-top bg-gradient-to-b from-gold to-gold/10"
          initial={{ scaleY: 0 }}
          animate={inView ? { scaleY: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.5 }}
        />
        {!reduce && (
          <motion.span
            className="absolute -left-[3px] h-[7px] w-[7px] rounded-full bg-gold-soft shadow-[0_0_12px_3px_rgba(213,165,59,0.7)]"
            animate={{ y: [0, 56], opacity: [0, 1, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {NODES.map((n, i) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.7 + i * 0.08, duration: 0.6 }}
            whileTap={{ scale: 0.97 }}
            className={cn(
              "relative rounded-2xl border border-white/15 bg-white/[0.08] p-4 text-left",
              i === NODES.length - 1 && "col-span-2 sm:col-span-1",
            )}
          >
            <span className="absolute -top-3 left-1/2 h-3 w-px bg-gold/60" />
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#efc96f] to-gold text-burgundy-deep">
              <n.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[0.95rem] font-semibold text-white">{n.label}</p>
            <p className="text-xs text-white/55">{n.sub}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default function Ecosystem() {
  return (
    <section id="ecosystem" className="px-3 py-6 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-burgundy-deep via-[#4b0a1f] to-burgundy py-24 sm:rounded-[2.5rem] sm:py-32">
        <div className="bg-grid-light mask-radial pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[50rem] -translate-x-1/2 rounded-full bg-maroon/40 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-gold/15 blur-[100px]" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            light
            eyebrow="Connected Education Ecosystem"
            title={
              <>
                Every academic operation, <span className="text-gradient-gold">connected through one platform</span>
              </>
            }
            description="Students, teachers, attendance, courses, examinations, assignments and reports are not separate tools. In RicozEdu they flow through one shared workspace."
          />

          <div className="mt-16 sm:mt-20">
            <Stage />
            <StackedEcosystem />
          </div>

          <p className="mt-12 text-center text-xs text-white/40">
            Illustrative visualization · dashboard content is sample UI data.
          </p>
        </div>
      </div>
    </section>
  );
}
