import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarCheck,
  Check,
  Clock,
  Download,
  FileText,
  FileVideo,
  Presentation,
  RotateCcw,
  X,
} from "lucide-react";
import Avatar from "../../components/ui/Avatar";
import { AreaChart, Donut, ProgressBar } from "../../components/ui/Charts";
import { cn } from "../../utils/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------------------------- Student Management ---------------------------- */
const STUDENTS = [
  { n: "Aarav Mehta", c: "Grade 8-B", s: "Active" },
  { n: "Sofia Rossi", c: "Grade 9-A", s: "New" },
  { n: "Liam Carter", c: "Grade 7-C", s: "Active" },
  { n: "Noor Hassan", c: "Grade 10-A", s: "Active" },
  { n: "Maya Chen", c: "Grade 6-B", s: "New" },
];

export function StudentPreview() {
  const [filter, setFilter] = useState("All");
  const list = STUDENTS.filter((s) => filter === "All" || s.s === filter);
  return (
    <div>
      <div className="mb-3 flex items-center gap-1.5">
        {["All", "Active", "New"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3 py-1 text-[0.7rem] font-semibold transition-all",
              filter === f ? "bg-burgundy text-white shadow-md" : "bg-white text-ink/55 hover:text-burgundy",
            )}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto text-[0.6rem] font-medium text-ink/35">SAMPLE DATA</span>
      </div>
      <ul className="space-y-1.5">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((s) => (
            <motion.li
              layout
              key={s.n}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md"
            >
              <Avatar name={s.n} className="h-9 w-9 text-xs" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.82rem] font-semibold text-ink">{s.n}</p>
                <p className="text-[0.68rem] text-ink/45">{s.c}</p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.62rem] font-semibold",
                  s.s === "New" ? "bg-gold/20 text-[#8f6a0e]" : "bg-maroon/10 text-maroon",
                )}
              >
                {s.s}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/* ---------------------------- Teacher Management ---------------------------- */
const TEACHERS = [
  { n: "Priya Nair", sub: "Mathematics", v: 82 },
  { n: "Daniel Okoye", sub: "Physics", v: 64 },
  { n: "Elena Petrova", sub: "Literature", v: 48 },
];
export function TeacherPreview() {
  return (
    <div className="space-y-3">
      {TEACHERS.map((t, i) => (
        <div key={t.n} className="flex items-center gap-3">
          <Avatar name={t.n} className="h-8 w-8" />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex justify-between text-[0.72rem]">
              <span className="font-semibold text-ink">{t.n}</span>
              <span className="text-ink/45">{t.sub}</span>
            </div>
            <ProgressBar value={t.v} delay={i * 0.12} />
          </div>
        </div>
      ))}
      <p className="text-[0.62rem] text-ink/40">Weekly teaching load · sample data</p>
    </div>
  );
}

/* ---------------------------- Departments & Courses ---------------------------- */
const DEPTS: Record<string, string[]> = {
  Science: ["Physics 101", "Chemistry 102", "Biology 103"],
  Commerce: ["Accounting 201", "Economics 202", "Business Studies"],
  Arts: ["World History", "Literature 301", "Fine Arts"],
};
export function DeptPreview() {
  const [dept, setDept] = useState("Science");
  return (
    <div>
      <div className="relative flex gap-1 rounded-xl bg-white p-1 shadow-sm">
        {Object.keys(DEPTS).map((d) => (
          <button
            key={d}
            onClick={() => setDept(d)}
            className={cn(
              "relative flex-1 rounded-lg py-1.5 text-[0.72rem] font-semibold transition-colors",
              dept === d ? "text-white" : "text-ink/55 hover:text-burgundy",
            )}
          >
            {dept === d && (
              <motion.span
                layoutId="dept-pill"
                className="absolute inset-0 rounded-lg bg-gradient-to-br from-maroon to-burgundy"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative">{d}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.ul
          key={dept}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
          initial="hidden"
          animate="show"
          exit={{ opacity: 0 }}
          className="mt-3 space-y-1.5 border-l-2 border-dashed border-burgundy/20 pl-4"
        >
          {DEPTS[dept].map((c) => (
            <motion.li
              key={c}
              variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
              className="relative rounded-lg bg-white px-3 py-2 text-[0.78rem] font-medium text-ink shadow-sm"
            >
              <span className="absolute top-1/2 -left-[1.15rem] h-[2px] w-3 bg-burgundy/20" />
              {c}
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}

/* --------------------------------- Attendance --------------------------------- */
const ROLL = ["AM", "SR", "LC", "NH", "MC", "RK", "TP", "JD", "EB", "OS", "KL", "VN"];
export function AttendancePreview() {
  const [absent, setAbsent] = useState<number[]>([3, 8]);
  const present = ROLL.length - absent.length;
  const pct = Math.round((present / ROLL.length) * 100);
  const toggle = (i: number) => setAbsent((a) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i]));
  return (
    <div className="flex items-center gap-4">
      <div className="grid flex-1 grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-4 xl:grid-cols-6">
        {ROLL.map((r, i) => {
          const isAbsent = absent.includes(i);
          return (
            <motion.button
              key={r}
              whileTap={{ scale: 0.88 }}
              onClick={() => toggle(i)}
              aria-label={`${r} ${isAbsent ? "absent" : "present"}`}
              className={cn(
                "flex aspect-square items-center justify-center rounded-lg text-[0.65rem] font-bold transition-colors duration-300",
                isAbsent ? "bg-ink/[0.07] text-ink/35" : "bg-gradient-to-br from-maroon to-burgundy text-white shadow-sm",
              )}
            >
              {isAbsent ? <X className="h-3.5 w-3.5" /> : r}
            </motion.button>
          );
        })}
      </div>
      <div className="shrink-0 text-center">
        <Donut value={pct} size={74} stroke={8} color="#A51C48">
          <span className="font-display text-sm font-bold text-ink">{pct}%</span>
        </Donut>
        <p className="mt-1 text-[0.6rem] text-ink/45">Tap to toggle</p>
      </div>
    </div>
  );
}

/* ---------------------------- Examinations & Results ---------------------------- */
const MARKS = [
  { s: "Mathematics", v: 86, g: "A" },
  { s: "Science", v: 78, g: "B+" },
  { s: "English", v: 91, g: "A+" },
  { s: "History", v: 72, g: "B" },
];
export function ExamPreview() {
  return (
    <div className="space-y-2.5">
      {MARKS.map((m, i) => (
        <div key={m.s} className="flex items-center gap-3">
          <span className="w-[4.6rem] shrink-0 text-[0.72rem] font-medium text-ink/70">{m.s}</span>
          <div className="flex-1">
            <ProgressBar value={m.v} delay={i * 0.1} color="linear-gradient(90deg,#D5A53B,#A51C48)" />
          </div>
          <span className="w-7 text-right text-[0.72rem] font-bold text-burgundy">{m.g}</span>
        </div>
      ))}
      <div className="flex items-center gap-1.5 pt-1 text-[0.65rem] font-semibold text-maroon">
        <Check className="h-3 w-3" /> Results published · sample
      </div>
    </div>
  );
}

/* ---------------------------- Assignments & Submissions ---------------------------- */
export function AssignmentPreview() {
  const subs = [
    { n: "Aarav Mehta", ok: true },
    { n: "Sofia Rossi", ok: true },
    { n: "Liam Carter", ok: false },
    { n: "Noor Hassan", ok: true },
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between text-[0.75rem]">
          <span className="font-semibold text-ink">Algebra Worksheet 4</span>
          <span className="text-ink/45">18 / 24</span>
        </div>
        <ProgressBar value={75} className="mt-2" />
      </div>
      <ul className="space-y-1.5">
        {subs.map((s) => (
          <li key={s.n} className="flex items-center gap-2 text-[0.72rem] text-ink/70">
            <Avatar name={s.n} className="h-6 w-6 text-[0.5rem]" />
            <span className="flex-1">{s.n}</span>
            {s.ok ? (
              <span className="flex items-center gap-1 font-semibold text-maroon">
                <Check className="h-3 w-3" /> Submitted
              </span>
            ) : (
              <span className="flex items-center gap-1 font-medium text-ink/40">
                <Clock className="h-3 w-3" /> Pending
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------- Learning Materials ----------------------------- */
const FILES = [
  { n: "Algebra Notes.pdf", m: "PDF · Notes", icon: FileText, c: "bg-maroon" },
  { n: "Lecture 04 — Waves", m: "Video · Lecture", icon: FileVideo, c: "bg-burgundy" },
  { n: "Cell Biology Deck", m: "Slides · Class 9", icon: Presentation, c: "bg-gold !text-burgundy-deep" },
];
export function MaterialsPreview() {
  return (
    <ul className="space-y-2">
      {FILES.map((f, i) => (
        <motion.li
          key={f.n}
          whileHover={{ x: 6 }}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          className="group/file flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm"
        >
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg text-white", f.c)}>
            <f.icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.78rem] font-semibold text-ink">{f.n}</span>
            <span className="block text-[0.64rem] text-ink/45">{f.m}</span>
          </span>
          <Download className="h-3.5 w-3.5 text-ink/25 transition-colors group-hover/file:text-maroon" />
        </motion.li>
      ))}
    </ul>
  );
}

/* ----------------------------- Reports & Analytics ----------------------------- */
const REPORT = {
  Weekly: [40, 55, 48, 70, 62, 80, 76],
  Monthly: [52, 60, 56, 68, 74, 70, 90],
};
export function ReportsPreview() {
  const [mode, setMode] = useState<keyof typeof REPORT>("Weekly");
  return (
    <div>
      <div className="mb-3 flex items-center gap-1 rounded-lg bg-white/10 p-1 text-[0.7rem] font-semibold">
        {(Object.keys(REPORT) as (keyof typeof REPORT)[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              "flex-1 rounded-md py-1 transition-colors",
              mode === m ? "bg-gold text-burgundy-deep" : "text-white/70 hover:text-white",
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="h-28">
        <AreaChart data={REPORT[mode]} color="#E9C066" min={30} max={100} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {["Attendance", "Avg. score", "Submissions"].map((l) => (
          <div key={l} className="rounded-lg bg-white/[0.08] py-2 text-[0.62rem] font-medium text-white/70">
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- Notifications -------------------------------- */
const NOTES = [
  { id: 1, t: "Assignment due tomorrow", s: "Algebra Worksheet 4", icon: FileText },
  { id: 2, t: "Attendance recorded", s: "Grade 8-B · Period 2", icon: CalendarCheck },
  { id: 3, t: "Results published", s: "Term 1 examinations", icon: Check },
];
export function NotificationsPreview() {
  const [items, setItems] = useState(NOTES);
  return (
    <div>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {items.map((n) => (
            <motion.li
              layout
              key={n.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
              className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 shadow-sm"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-burgundy/[0.07] text-maroon">
                <n.icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.74rem] font-semibold text-ink">{n.t}</span>
                <span className="block truncate text-[0.62rem] text-ink/45">{n.s}</span>
              </span>
              <button
                onClick={() => setItems((x) => x.filter((i) => i.id !== n.id))}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-ink/30 transition-colors hover:bg-soft hover:text-maroon"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {items.length === 0 && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setItems(NOTES)}
          className="mx-auto flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[0.72rem] font-semibold text-maroon shadow-sm"
        >
          <RotateCcw className="h-3 w-3" /> All caught up · replay
        </motion.button>
      )}
    </div>
  );
}
