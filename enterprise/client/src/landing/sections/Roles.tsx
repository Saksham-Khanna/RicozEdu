import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, GraduationCap, Presentation, ShieldCheck, Users } from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import { LogoMark } from "../components/ui/Logo";
import {
  InstitutionAdminView,
  ParentView,
  StudentView,
  SuperAdminView,
  TeacherView,
} from "../components/mockups/RoleDashboards";
import { cn } from "../utils/cn";
import Reveal from "../components/ui/Reveal";

const ROLES = [
  {
    id: "super",
    label: "Super Admin",
    icon: ShieldCheck,
    blurb: "Oversee institutions and control which modules each one can use.",
    View: SuperAdminView,
  },
  {
    id: "admin",
    label: "Institution Admin",
    icon: Building2,
    blurb: "Run the institution day to day — people, departments, courses and reports.",
    View: InstitutionAdminView,
  },
  {
    id: "teacher",
    label: "Teacher",
    icon: Presentation,
    blurb: "Classes, attendance, assignments and results in one focused workspace.",
    View: TeacherView,
  },
  {
    id: "student",
    label: "Student",
    icon: GraduationCap,
    blurb: "Timetable, assignments, materials and results — everything in one place.",
    View: StudentView,
  },
  {
    id: "parent",
    label: "Parent",
    icon: Users,
    blurb: "Stay informed about attendance, results and notifications.",
    View: ParentView,
  },
];

export default function Roles() {
  const [active, setActive] = useState(ROLES[1].id);
  const role = ROLES.find((r) => r.id === active)!;
  const idx = ROLES.findIndex((r) => r.id === active);

  return (
    <section id="roles" className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div className="pointer-events-none absolute top-20 right-0 h-96 w-96 rounded-full bg-maroon/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Role-Based Experience"
          title={
            <>
              The right view for <span className="text-gradient">every person</span>
            </>
          }
          description="Each role signs in to a workspace designed around what they need to do. Switch between roles to preview the experience."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[320px_1fr] lg:gap-10">
          {/* selector */}
          <Reveal>
            <div
              role="tablist"
              aria-label="Select a role"
              className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {ROLES.map((r) => {
                const on = r.id === active;
                return (
                  <button
                    key={r.id}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(r.id)}
                    className={cn(
                      "group relative shrink-0 rounded-2xl border px-4 py-3 text-left transition-colors lg:w-full lg:px-5 lg:py-4",
                      on ? "border-transparent" : "border-burgundy/10 bg-white hover:border-burgundy/30",
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="role-active"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-br from-burgundy to-maroon shadow-[0_18px_40px_-16px_rgba(114,13,44,0.7)]"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                          on ? "bg-white/15 text-gold" : "bg-burgundy/[0.06] text-maroon group-hover:bg-burgundy/10",
                        )}
                      >
                        <r.icon className="h-4.5 w-4.5" />
                      </span>
                      <span>
                        <span className={cn("block text-[0.95rem] font-semibold whitespace-nowrap", on ? "text-white" : "text-ink")}>
                          {r.label}
                        </span>
                        <span className={cn("mt-0.5 hidden text-xs leading-snug lg:block", on ? "text-white/70" : "text-ink/50")}>
                          {r.blurb}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* preview */}
          <Reveal delay={0.1}>
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-maroon/15 via-transparent to-gold/20 blur-2xl" />
              <div className="shadow-elev overflow-hidden rounded-2xl border border-burgundy/10 bg-white">
                <div className="flex items-center gap-3 border-b border-burgundy/[0.07] bg-soft px-4 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ec6a5e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#f4bf4f]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#61c554]" />
                  </div>
                  <div className="mx-auto flex h-6 items-center gap-1.5 rounded-md bg-white px-3 text-[0.62rem] font-medium text-ink/45">
                    <LogoMark className="h-3 w-3" />
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={role.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                      >
                        {role.label} Dashboard
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  <span className="hidden text-[0.6rem] font-semibold text-ink/35 sm:block">SAMPLE UI</span>
                </div>
                <div className="relative min-h-[26rem] bg-soft/70 p-3 sm:p-5">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={role.id}
                      initial={{ opacity: 0, y: 18, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.99 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <role.View />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              <p className="mt-4 text-center text-xs text-ink/40">
                Role {idx + 1} of {ROLES.length} · Illustrative layouts with sample data
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
