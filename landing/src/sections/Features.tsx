import type { MouseEvent, ReactNode } from "react";
import { motion } from "motion/react";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileCheck2,
  FolderOpen,
  GraduationCap,
  Network,
  type LucideIcon,
} from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import { cn } from "../utils/cn";
import {
  AssignmentPreview,
  AttendancePreview,
  DeptPreview,
  ExamPreview,
  MaterialsPreview,
  NotificationsPreview,
  ReportsPreview,
  StudentPreview,
  TeacherPreview,
} from "./features/Previews";

interface CardProps {
  icon: LucideIcon;
  title: string;
  desc: string;
  className?: string;
  dark?: boolean;
  wide?: boolean;
  delay?: number;
  children: ReactNode;
}

/** Feature tile with depth hover + cursor spotlight, hosting an interactive preview. */
function FeatureCard({ icon: Icon, title, desc, className, dark, wide, delay = 0, children }: CardProps) {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <motion.div
        onMouseMove={onMove}
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className={cn(
          "group relative h-full overflow-hidden rounded-3xl border p-6 transition-shadow duration-500 sm:p-7",
          dark
            ? "border-white/10 bg-gradient-to-br from-burgundy to-burgundy-deep text-white hover:shadow-[0_34px_70px_-26px_rgba(58,6,22,0.7)]"
            : "border-burgundy/10 bg-white hover:shadow-[0_34px_70px_-30px_rgba(58,6,22,0.4)]",
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: `radial-gradient(320px circle at var(--mx,50%) var(--my,50%), ${
              dark ? "rgba(213,165,59,0.18)" : "rgba(165,28,72,0.08)"
            }, transparent 70%)`,
          }}
        />
        <div className={cn("relative flex h-full flex-col gap-6", wide && "lg:flex-row lg:items-center lg:gap-10")}>
          <div className={cn(wide && "lg:w-[42%] lg:shrink-0")}>
            <span
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110",
                dark ? "bg-white/10 text-gold" : "bg-gradient-to-br from-maroon to-burgundy text-white shadow-lg shadow-maroon/25",
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            <h3 className={cn("mt-5 text-xl font-bold", dark ? "text-white" : "text-ink")}>{title}</h3>
            <p className={cn("mt-2 text-[0.9rem] leading-relaxed", dark ? "text-white/65" : "text-ink/60")}>{desc}</p>
          </div>
          <div
            className={cn(
              "rounded-2xl p-4",
              dark ? "bg-white/[0.06] ring-1 ring-white/10" : "bg-soft/80 ring-1 ring-burgundy/[0.05]",
              wide ? "lg:flex-1" : "mt-auto",
            )}
          >
            {children}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Features() {
  return (
    <section id="features" className="relative overflow-hidden bg-soft py-24 sm:py-32">
      <div className="bg-grid mask-radial pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute top-1/3 -left-40 h-96 w-96 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Features"
          title={
            <>
              Every academic workflow, <span className="text-gradient">ready to explore</span>
            </>
          }
          description="Ten core modules working together. Try the interactive previews below — they use sample data to show how each area of RicozEdu feels in daily use."
        />

        <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6">
          <FeatureCard
            className="lg:col-span-4"
            wide
            icon={GraduationCap}
            title="Student Management"
            desc="Maintain complete student profiles, class assignments and enrolment status in one searchable, organized record."
          >
            <StudentPreview />
          </FeatureCard>
          <FeatureCard
            className="lg:col-span-2"
            delay={0.08}
            icon={ClipboardList}
            title="Teacher Management"
            desc="Keep staff profiles, subject assignments and teaching load clearly organized."
          >
            <TeacherPreview />
          </FeatureCard>

          <FeatureCard
            className="lg:col-span-3"
            icon={Network}
            title="Departments & Courses"
            desc="Build your academic structure — departments, programs and courses — and keep it consistent across the institution."
          >
            <DeptPreview />
          </FeatureCard>
          <FeatureCard
            className="lg:col-span-3"
            delay={0.08}
            icon={CalendarCheck}
            title="Attendance"
            desc="Record daily attendance in a tap and keep a clear picture of presence across classes."
          >
            <AttendancePreview />
          </FeatureCard>

          <FeatureCard
            className="lg:col-span-2"
            icon={FileCheck2}
            title="Examinations & Results"
            desc="Organize examinations and publish results in a structured, readable format."
          >
            <ExamPreview />
          </FeatureCard>
          <FeatureCard
            className="lg:col-span-2"
            delay={0.08}
            icon={BookOpen}
            title="Assignments & Submissions"
            desc="Assign work, collect submissions and see who has — and hasn't — turned it in."
          >
            <AssignmentPreview />
          </FeatureCard>
          <FeatureCard
            className="md:col-span-2 lg:col-span-2"
            delay={0.16}
            icon={FolderOpen}
            title="Learning Materials"
            desc="Share notes, lectures and slides with the right classes in one organized library."
          >
            <MaterialsPreview />
          </FeatureCard>

          <FeatureCard
            className="lg:col-span-4"
            dark
            wide
            icon={BarChart3}
            title="Reports & Analytics"
            desc="Turn academic activity into clear visual reports so decisions are based on what is actually happening."
          >
            <ReportsPreview />
          </FeatureCard>
          <FeatureCard
            className="lg:col-span-2"
            delay={0.08}
            icon={Bell}
            title="Notifications"
            desc="Keep students, teachers and parents informed about what matters."
          >
            <NotificationsPreview />
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}
