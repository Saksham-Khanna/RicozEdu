import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Bell, Check, CheckCircle2, Clock, FileText, PlayCircle } from "lucide-react";
import { AreaChart, Bars, Donut, ProgressBar } from "../ui/Charts";
import Avatar from "../ui/Avatar";
import CountUp from "../ui/CountUp";
import { cn } from "../../utils/cn";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const rise = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
};

function Grid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className={cn("grid gap-3", className)}>
      {children}
    </motion.div>
  );
}
function Panel({ title, right, children, className }: { title: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.div variants={rise} className={cn("rounded-xl border border-burgundy/[0.07] bg-white p-3.5 shadow-sm", className)}>
      <div className="mb-2.5 flex items-center justify-between">
        <h4 className="font-sans text-[0.78rem] font-semibold tracking-normal text-ink">{title}</h4>
        {right}
      </div>
      {children}
    </motion.div>
  );
}
function Stat({ label, value, suffix, text }: { label: string; value?: number; suffix?: string; text?: string }) {
  return (
    <motion.div variants={rise} className="rounded-xl border border-burgundy/[0.07] bg-white p-3 shadow-sm">
      <p className="text-[0.65rem] font-medium text-ink/50">{label}</p>
      <p className="font-display mt-1 text-xl leading-none font-bold text-ink">
        {value !== undefined ? <CountUp to={value} suffix={suffix} duration={1} /> : text}
      </p>
    </motion.div>
  );
}
const Chip = ({ children, tone = "maroon" }: { children: ReactNode; tone?: "maroon" | "gold" | "ink" }) => (
  <span
    className={cn(
      "rounded-full px-2 py-0.5 text-[0.6rem] font-semibold",
      tone === "maroon" && "bg-maroon/10 text-maroon",
      tone === "gold" && "bg-gold/20 text-[#8f6a0e]",
      tone === "ink" && "bg-ink/[0.07] text-ink/55",
    )}
  >
    {children}
  </span>
);

/* ------------------------------- Super Admin ------------------------------- */
function Switch({ on: initial }: { on: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button
      onClick={() => setOn((o) => !o)}
      aria-pressed={on}
      className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-maroon" : "bg-ink/15")}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow"
        style={{ left: on ? 18 : 2 }}
      />
    </button>
  );
}
export function SuperAdminView() {
  return (
    <Grid className="md:grid-cols-6">
      <div className="grid grid-cols-3 gap-3 md:col-span-6">
        <Stat label="Institutions" text="Multi-tenant" />
        <Stat label="Admins" text="Per institution" />
        <Stat label="Platform modules" value={10} />
      </div>
      <Panel title="Institutions" right={<Chip tone="ink">Sample</Chip>} className="md:col-span-4">
        <ul className="space-y-2">
          {["Sample School", "Sample College", "Sample University", "Sample Coaching Institute"].map((n, i) => (
            <li key={n} className="flex items-center gap-3 rounded-lg bg-soft/70 px-3 py-2">
              <Avatar name={n} tone={i} className="h-7 w-7" />
              <span className="flex-1 text-[0.78rem] font-medium text-ink">{n}</span>
              <Chip>{i === 3 ? "Onboarding" : "Active"}</Chip>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Module access" className="md:col-span-2">
        <ul className="space-y-2.5">
          {[
            ["Attendance", true],
            ["Examinations", true],
            ["Reports", false],
          ].map(([l, on]) => (
            <li key={l as string} className="flex items-center justify-between text-[0.75rem] text-ink/70">
              {l as string}
              <Switch on={on as boolean} />
            </li>
          ))}
        </ul>
      </Panel>
    </Grid>
  );
}

/* ----------------------------- Institution Admin ----------------------------- */
export function InstitutionAdminView() {
  return (
    <Grid className="md:grid-cols-4">
      <Stat label="Students" value={1248} />
      <Stat label="Teachers" value={86} />
      <Stat label="Departments" value={8} />
      <Stat label="Courses" value={42} />
      <Panel title="Attendance this week" className="md:col-span-2">
        <div className="h-24">
          <AreaChart data={[78, 84, 80, 90, 86, 94, 92]} min={60} max={100} />
        </div>
      </Panel>
      <Panel title="Department activity" className="md:col-span-2">
        <ul className="space-y-2.5">
          {[
            ["Science", 82],
            ["Commerce", 64],
            ["Arts", 71],
          ].map(([l, v], i) => (
            <li key={l as string}>
              <div className="mb-1 flex justify-between text-[0.7rem] text-ink/65">
                <span>{l}</span>
                <span>{v}%</span>
              </div>
              <ProgressBar value={v as number} delay={i * 0.1} />
            </li>
          ))}
        </ul>
      </Panel>
    </Grid>
  );
}

/* --------------------------------- Teacher --------------------------------- */
export function TeacherView() {
  const [absent, setAbsent] = useState<number[]>([2]);
  const names = ["Aarav Mehta", "Sofia Rossi", "Liam Carter", "Noor Hassan", "Maya Chen"];
  return (
    <Grid className="md:grid-cols-5">
      <Panel title="Today's classes" className="md:col-span-3">
        <ul className="space-y-2">
          {[
            ["09:00", "Mathematics · Grade 8-B", true],
            ["11:00", "Mathematics · Grade 9-A", false],
            ["14:00", "Doubt-clearing session", false],
          ].map(([t, l, now]) => (
            <li
              key={l as string}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2",
                now ? "bg-gradient-to-r from-maroon to-burgundy text-white" : "bg-soft/70 text-ink",
              )}
            >
              <span className={cn("text-[0.7rem] font-bold", now ? "text-gold-soft" : "text-maroon")}>{t as string}</span>
              <span className="flex-1 text-[0.78rem] font-medium">{l as string}</span>
              {now && <span className="rounded-full bg-white/20 px-2 py-0.5 text-[0.55rem] font-semibold">NEXT</span>}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="To review" className="md:col-span-2">
        <div className="flex items-center gap-4">
          <Donut value={66} size={70} stroke={8} color="#D5A53B">
            <span className="text-xs font-bold text-ink">16/24</span>
          </Donut>
          <p className="text-[0.72rem] leading-snug text-ink/60">Submissions received for Algebra Worksheet 4</p>
        </div>
      </Panel>
      <Panel title="Quick attendance · Grade 8-B" right={<Chip tone="ink">Tap to toggle</Chip>} className="md:col-span-5">
        <div className="flex flex-wrap gap-2">
          {names.map((n, i) => {
            const a = absent.includes(i);
            return (
              <motion.button
                key={n}
                whileTap={{ scale: 0.94 }}
                onClick={() => setAbsent((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
                className={cn(
                  "flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-[0.72rem] font-medium transition-colors",
                  a ? "bg-ink/[0.06] text-ink/40" : "bg-maroon/10 text-maroon",
                )}
              >
                <Avatar name={n} className="h-6 w-6 text-[0.5rem]" />
                {n.split(" ")[0]}
                {a ? <Clock className="h-3 w-3" /> : <Check className="h-3 w-3" />}
              </motion.button>
            );
          })}
        </div>
      </Panel>
    </Grid>
  );
}

/* --------------------------------- Student --------------------------------- */
export function StudentView() {
  return (
    <Grid className="md:grid-cols-6">
      <motion.div
        variants={rise}
        className="relative overflow-hidden rounded-xl bg-gradient-to-br from-burgundy to-maroon p-4 text-white md:col-span-6"
      >
        <div className="absolute -top-8 -right-8 h-28 w-28 rounded-full bg-gold/30 blur-2xl" />
        <p className="text-[0.65rem] font-medium text-white/60">Next class</p>
        <p className="font-display text-lg font-bold">Physics · Wave Motion</p>
        <p className="text-[0.72rem] text-gold-soft">Today · 10:30 · Room 204 (sample)</p>
      </motion.div>
      <Panel title="Assignments due" className="md:col-span-3">
        <ul className="space-y-2">
          {[
            ["Algebra Worksheet 4", "Tomorrow", "gold"],
            ["Lab Report: Optics", "In 3 days", "ink"],
            ["Essay: Industrial Era", "Next week", "ink"],
          ].map(([t, d, tone]) => (
            <li key={t} className="flex items-center gap-2 text-[0.75rem] text-ink/75">
              <FileText className="h-3.5 w-3.5 text-maroon" />
              <span className="flex-1">{t}</span>
              <Chip tone={tone as "gold" | "ink"}>{d}</Chip>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Recent results" className="md:col-span-3">
        <div className="h-20">
          <Bars data={[78, 84, 72, 91, 88]} highlight={3} labels={["Math", "Sci", "Eng", "Hist", "Art"]} />
        </div>
      </Panel>
      <Panel title="Learning materials" className="md:col-span-6">
        <div className="grid gap-2 sm:grid-cols-2">
          {["Lecture 04 — Waves", "Algebra Notes.pdf"].map((m, i) => (
            <div key={m} className="flex items-center gap-2.5 rounded-lg bg-soft/70 px-3 py-2 text-[0.75rem] font-medium text-ink">
              {i === 0 ? <PlayCircle className="h-4 w-4 text-maroon" /> : <FileText className="h-4 w-4 text-maroon" />}
              {m}
            </div>
          ))}
        </div>
      </Panel>
    </Grid>
  );
}

/* ---------------------------------- Parent ---------------------------------- */
export function ParentView() {
  return (
    <Grid className="md:grid-cols-6">
      <motion.div variants={rise} className="flex items-center gap-3 rounded-xl border border-burgundy/[0.07] bg-white p-3.5 shadow-sm md:col-span-6">
        <Avatar name="Aarav Mehta" className="h-11 w-11 text-sm" />
        <div className="flex-1">
          <p className="text-sm font-bold text-ink">Aarav Mehta</p>
          <p className="text-[0.7rem] text-ink/50">Grade 8-B · Sample child profile</p>
        </div>
        <Chip>Linked</Chip>
      </motion.div>
      <Panel title="Attendance" className="md:col-span-2">
        <div className="flex flex-col items-center gap-2">
          <Donut value={94} size={78} stroke={9}>
            <span className="font-display text-sm font-bold text-ink">94%</span>
          </Donut>
          <span className="text-[0.65rem] text-ink/45">This term</span>
        </div>
      </Panel>
      <Panel title="Latest results" className="md:col-span-4">
        <ul className="space-y-2.5">
          {[
            ["Mathematics", 86],
            ["Science", 78],
            ["English", 91],
          ].map(([s, v], i) => (
            <li key={s as string} className="flex items-center gap-3 text-[0.72rem] text-ink/70">
              <span className="w-20">{s}</span>
              <ProgressBar value={v as number} delay={i * 0.1} color="linear-gradient(90deg,#D5A53B,#A51C48)" className="flex-1" />
              <span className="w-6 text-right font-bold text-burgundy">{v}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Notifications" right={<Bell className="h-3.5 w-3.5 text-maroon" />} className="md:col-span-6">
        <ul className="space-y-1.5 text-[0.75rem] text-ink/70">
          {["Assignment due tomorrow — Algebra Worksheet 4", "Term 1 results have been published"].map((n) => (
            <li key={n} className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold" /> {n}
            </li>
          ))}
        </ul>
      </Panel>
    </Grid>
  );
}
