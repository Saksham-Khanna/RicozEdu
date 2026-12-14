import { motion } from "motion/react";
import { CalendarCheck, GraduationCap, Users } from "lucide-react";
import { AreaChart, Bars } from "../ui/Charts";
import { LogoMark } from "../ui/Logo";
import { cn } from "../../utils/cn";

const MINI = [
  { label: "Students", icon: Users, v: "Profiles" },
  { label: "Teachers", icon: GraduationCap, v: "Staff" },
  { label: "Attendance", icon: CalendarCheck, v: "Daily" },
];

/** Compact RicozEdu dashboard used in the ecosystem hub and onboarding visuals. */
export default function MiniDashboard({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]", className)}>
      <div className="flex items-center gap-2 border-b border-burgundy/[0.07] bg-soft px-3 py-2">
        <LogoMark className="h-4 w-4" />
        <span className="font-display text-[0.7rem] font-bold text-burgundy">
          Ricoz<span className="text-gold">Edu</span>
        </span>
        <span className="ml-auto rounded-full bg-burgundy/[0.06] px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide text-maroon">
          SAMPLE DATA
        </span>
      </div>
      <div className="flex-1 space-y-2 bg-soft/60 p-3">
        <div className="grid grid-cols-3 gap-2">
          {MINI.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 + i * 0.1 }}
              className="rounded-lg bg-white p-2 shadow-sm"
            >
              <m.icon className="h-3.5 w-3.5 text-maroon" />
              <p className="mt-1 text-[0.55rem] text-ink/45">{m.label}</p>
              <p className="text-[0.7rem] font-bold text-ink">{m.v}</p>
            </motion.div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2">
          <div className="col-span-3 rounded-lg bg-white p-2 shadow-sm">
            <p className="mb-1 text-[0.6rem] font-semibold text-ink">Academic overview</p>
            <div className="h-14">
              <AreaChart data={[30, 44, 38, 56, 50, 70, 66, 84]} color="#A51C48" delay={0.8} />
            </div>
          </div>
          <div className="col-span-2 rounded-lg bg-white p-2 shadow-sm">
            <p className="mb-1 text-[0.6rem] font-semibold text-ink">Results</p>
            <div className="h-14">
              <Bars data={[50, 72, 60, 88, 66]} highlight={3} color="#D5A53B" muted="#F0E3C1" delay={0.9} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
