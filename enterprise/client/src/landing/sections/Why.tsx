import { motion } from "motion/react";
import { Blocks, Building2, GitMerge, Layers, UserCog, Zap } from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import { BRAND } from "../config/site";

const POINTS = [
  {
    icon: Layers,
    title: "Unified Academic Management",
    desc: "Students, staff, courses, attendance and examinations live together instead of across disconnected tools.",
  },
  {
    icon: UserCog,
    title: "Role-Based Access",
    desc: "Super admins, institution admins, teachers, students and parents each see the workspace made for them.",
  },
  {
    icon: Building2,
    title: "Institution-Level Data Separation",
    desc: "Each institution's records are kept separate from every other institution on the platform.",
  },
  {
    icon: Zap,
    title: "Simplified Daily Operations",
    desc: "Routine tasks like marking attendance or publishing results become quick, consistent workflows.",
  },
  {
    icon: GitMerge,
    title: "Connected Academic Workflows",
    desc: "Actions in one module — an assignment, an exam, an attendance record — flow into reports and notifications.",
  },
  {
    icon: Blocks,
    title: "Scalable Platform Architecture",
    desc: "A modular foundation designed to grow with your institution's structure and needs.",
  },
];

export default function Why() {
  return (
    <section id="about" className="relative overflow-hidden bg-soft py-24 sm:py-32">
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-maroon/10 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            align="left"
            eyebrow="Why RicozEdu?"
            title={
              <>
                Built to make institutions <span className="text-gradient">simpler to run</span>
              </>
            }
            description="RicozEdu is an education management platform designed around how institutions actually work — connected, role-aware and ready to grow."
          />
          <Reveal delay={0.2} className="mt-10 hidden lg:block">
            <div className="font-display space-y-1 text-5xl leading-none font-extrabold">
              {BRAND.slogan.split(". ").map((w, i) => (
                <motion.p
                  key={w}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.15, duration: 0.6 }}
                  className={i === 1 ? "text-gradient" : i === 2 ? "text-gold" : "text-burgundy/20"}
                >
                  {w.replace(".", "")}.
                </motion.p>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="grid gap-x-10 sm:grid-cols-2">
          {POINTS.map((p, i) => (
            <Reveal key={p.title} delay={(i % 2) * 0.1}>
              <div className="group relative border-t border-burgundy/15 py-8">
                <span className="absolute top-[-1px] left-0 h-[2px] w-0 bg-gradient-to-r from-maroon to-gold transition-all duration-700 group-hover:w-full" />
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-maroon shadow-sm ring-1 ring-burgundy/10 transition-all duration-500 group-hover:rotate-[-6deg] group-hover:bg-gradient-to-br group-hover:from-maroon group-hover:to-burgundy group-hover:text-white group-hover:shadow-lg group-hover:shadow-maroon/30">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-sm font-bold text-burgundy/25 transition-colors group-hover:text-gold">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-ink">{p.title}</h3>
                <p className="mt-2 text-[0.92rem] leading-relaxed text-ink/60">{p.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
