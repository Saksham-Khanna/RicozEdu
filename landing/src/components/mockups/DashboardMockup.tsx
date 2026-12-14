import { motion, type Variants } from "motion/react";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Search,
  Users,
  CheckCircle2,
  Award,
} from "lucide-react";
import { AreaChart, Bars, Donut } from "../ui/Charts";
import CountUp from "../ui/CountUp";
import { LogoMark } from "../ui/Logo";
import { cn } from "../../utils/cn";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.55 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

const SIDEBAR = [LayoutDashboard, Users, GraduationCap, BookOpen, CalendarCheck, FileText, BarChart3, Bell];

const STATS = [
  { label: "Students", value: 1248, icon: Users, data: [3, 5, 4, 7, 6, 9, 8, 11], color: "#A51C48" },
  { label: "Teachers", value: 86, icon: GraduationCap, data: [4, 4, 5, 5, 6, 6, 7, 7], color: "#D5A53B" },
  { label: "Courses", value: 42, icon: BookOpen, data: [2, 3, 3, 5, 4, 6, 6, 8], color: "#720D2C" },
  { label: "Attendance", value: 94.2, suffix: "%", decimals: 1, icon: CalendarCheck, data: [6, 5, 7, 6, 8, 7, 9, 9], color: "#A51C48" },
];

const ACTIVITY = [
  { t: "Attendance marked · Grade 8-B", c: "bg-maroon" },
  { t: "New assignment published", c: "bg-gold" },
  { t: "Results published · Term 1", c: "bg-burgundy" },
];

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <motion.div
      variants={item}
      className={cn("rounded-xl border border-burgundy/[0.07] bg-white p-3 shadow-[0_1px_2px_rgba(58,6,22,0.04)]", className)}
    >
      {children}
    </motion.div>
  );
}

export default function DashboardMockup({ className }: { className?: string }) {
  return (
    <div className={cn("shadow-elev overflow-hidden rounded-2xl border border-burgundy/10 bg-white", className)}>
      {/* browser chrome */}
      <div className="flex items-center gap-3 border-b border-burgundy/[0.07] bg-soft px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ec6a5e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#f4bf4f]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#61c554]" />
        </div>
        <div className="mx-auto flex h-6 w-1/2 items-center justify-center gap-1.5 rounded-md bg-white text-[0.62rem] font-medium text-ink/45">
          <LogoMark className="h-3 w-3" /> RicozEdu · Institution Dashboard
        </div>
        <span className="hidden text-[0.6rem] font-semibold text-ink/35 sm:block">SAMPLE UI</span>
      </div>

      <div className="flex">
        {/* sidebar */}
        <motion.aside
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="hidden w-12 shrink-0 flex-col items-center gap-3 border-r border-burgundy/[0.07] bg-white py-4 sm:flex"
        >
          {SIDEBAR.map((Icon, i) => (
            <span
              key={i}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                i === 0 ? "bg-burgundy text-white" : "text-ink/35 hover:bg-soft",
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
          ))}
        </motion.aside>

        {/* main */}
        <motion.main
          variants={container}
          initial="hidden"
          animate="show"
          className="min-w-0 flex-1 space-y-3 bg-soft/70 p-3 sm:p-4"
        >
          <motion.div variants={item} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.62rem] text-ink/45">Welcome back</p>
              <p className="font-display text-sm font-bold text-ink">Institution Overview</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden h-7 w-32 items-center gap-1.5 rounded-lg bg-white px-2 text-[0.6rem] text-ink/35 sm:flex">
                <Search className="h-3 w-3" /> Search records
              </span>
              <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-white text-ink/60">
                <Bell className="h-3.5 w-3.5" />
                <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-maroon" />
              </span>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {STATS.map((s, i) => (
              <Card key={s.label} className="!p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[0.6rem] font-medium text-ink/50">{s.label}</span>
                  <s.icon className="h-3 w-3" style={{ color: s.color }} />
                </div>
                <p className="font-display mt-1 text-lg leading-none font-bold text-ink">
                  <CountUp to={s.value} decimals={s.decimals} suffix={s.suffix} delay={0.7 + i * 0.08} />
                </p>
                <div className="mt-1.5 h-6">
                  <AreaChart data={s.data} color={s.color} delay={0.9 + i * 0.1} strokeWidth={1.6} />
                </div>
              </Card>
            ))}
          </div>

          <div className="grid gap-2.5 md:grid-cols-5">
            <Card className="md:col-span-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Attendance trend</span>
                <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[0.55rem] font-semibold text-[#9a7413]">This term</span>
              </div>
              <div className="h-24 sm:h-28">
                <AreaChart data={[62, 70, 66, 78, 74, 85, 80, 90, 88, 95]} color="#A51C48" delay={1} min={50} max={100} />
              </div>
            </Card>
            <Card className="flex items-center gap-3 md:col-span-2 md:flex-col md:justify-center">
              <Donut value={78} size={76} stroke={9} color="#D5A53B" delay={1.1}>
                <span className="font-display text-sm font-bold text-ink">78%</span>
              </Donut>
              <div className="text-left md:text-center">
                <p className="text-xs font-semibold text-ink">Assignments submitted</p>
                <p className="text-[0.6rem] text-ink/45">Across all classes</p>
              </div>
            </Card>
          </div>

          <div className="grid gap-2.5 md:grid-cols-5">
            <Card className="md:col-span-2">
              <p className="mb-2 text-xs font-semibold text-ink">Exam performance</p>
              <div className="h-16">
                <Bars data={[45, 62, 55, 80, 70, 92, 66]} highlight={5} delay={1.1} />
              </div>
            </Card>
            <Card className="md:col-span-3">
              <p className="mb-2 text-xs font-semibold text-ink">Recent activity</p>
              <ul className="space-y-1.5">
                {ACTIVITY.map((a) => (
                  <li key={a.t} className="flex items-center gap-2 text-[0.65rem] text-ink/65">
                    <span className={cn("h-1.5 w-1.5 rounded-full", a.c)} />
                    {a.t}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </motion.main>
      </div>
    </div>
  );
}

/** Floating toast/chip used around dashboards. */
export function FloatChip({
  icon: Icon,
  title,
  sub,
  className,
  delay = 0,
  tone = "maroon",
}: {
  icon: typeof CheckCircle2 | typeof Award;
  title: string;
  sub: string;
  className?: string;
  delay?: number;
  tone?: "maroon" | "gold";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn("absolute z-20", className)}
    >
      <div className="animate-float flex items-center gap-2.5 rounded-xl border border-burgundy/10 bg-white/95 p-2.5 pr-4 shadow-[0_18px_40px_-14px_rgba(58,6,22,0.4)] backdrop-blur">
        <span
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg text-white",
            tone === "maroon" ? "bg-gradient-to-br from-maroon to-burgundy" : "bg-gradient-to-br from-[#e9c066] to-gold",
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-left">
          <span className="block text-[0.7rem] leading-tight font-semibold text-ink">{title}</span>
          <span className="block text-[0.6rem] text-ink/50">{sub}</span>
        </span>
      </div>
    </motion.div>
  );
}
