import { useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { Building2, Check, GraduationCap, School, University, Users } from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import MiniDashboard from "../components/mockups/MiniDashboard";
import { cn } from "../utils/cn";

/* -- step visuals -- */
function RegisterVisual() {
  const types = [
    { l: "School", i: School },
    { l: "College", i: GraduationCap },
    { l: "University", i: University },
    { l: "Institute", i: Users },
  ];
  const [sel, setSel] = useState(1);
  return (
    <div className="rounded-2xl border border-burgundy/10 bg-white p-5 shadow-elev">
      <p className="text-xs font-semibold text-ink/50">Institution name</p>
      <div className="mt-1.5 flex h-10 items-center rounded-lg border border-burgundy/15 bg-soft/60 px-3 text-sm text-ink">
        Sample Institution
        <motion.span
          className="ml-0.5 inline-block h-4 w-px bg-maroon"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      </div>
      <p className="mt-4 text-xs font-semibold text-ink/50">Institution type</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {types.map((t, i) => (
          <button
            key={t.l}
            onClick={() => setSel(i)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all",
              sel === i ? "border-maroon bg-maroon/[0.06] text-maroon" : "border-burgundy/10 text-ink/55 hover:border-burgundy/30",
            )}
          >
            <t.i className="h-4 w-4" />
            {t.l}
            {sel === i && <Check className="ml-auto h-3.5 w-3.5" />}
          </button>
        ))}
      </div>
      <div className="mt-5 flex h-10 items-center justify-center rounded-lg bg-gradient-to-br from-maroon to-burgundy text-sm font-semibold text-white">
        Register institution
      </div>
    </div>
  );
}

function StructureVisual() {
  const tree = [
    { l: "Institution", d: 0 },
    { l: "Departments", d: 1 },
    { l: "Courses", d: 2 },
    { l: "Classes & Batches", d: 3 },
  ];
  return (
    <div className="rounded-2xl border border-burgundy/10 bg-white p-5 shadow-elev">
      <div className="space-y-2.5">
        {tree.map((n, i) => (
          <motion.div
            key={n.l}
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: 0.15 * i, duration: 0.55 }}
            style={{ marginLeft: n.d * 22 }}
            className="relative flex items-center gap-3 rounded-xl border border-burgundy/10 bg-soft/60 px-3.5 py-2.5"
          >
            {n.d > 0 && <span className="absolute top-1/2 -left-[14px] h-px w-3 bg-burgundy/25" />}
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg text-[0.65rem] font-bold text-white",
                i % 2 ? "bg-gold !text-burgundy-deep" : "bg-gradient-to-br from-maroon to-burgundy",
              )}
            >
              {i + 1}
            </span>
            <span className="text-sm font-semibold text-ink">{n.l}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const STEPS: { n: string; title: string; desc: string; icon: typeof Building2; visual: ReactNode }[] = [
  {
    n: "01",
    title: "Register Your Institution",
    desc: "Create your institution's workspace and tell RicozEdu what kind of institution you run.",
    icon: Building2,
    visual: <RegisterVisual />,
  },
  {
    n: "02",
    title: "Configure Your Academic Structure",
    desc: "Set up departments, courses, classes and the people who belong to them — a foundation that matches how you work.",
    icon: GraduationCap,
    visual: <StructureVisual />,
  },
  {
    n: "03",
    title: "Manage Your Institution Through RicozEdu",
    desc: "Run attendance, assignments, examinations, materials and reports from one connected platform.",
    icon: Users,
    visual: <MiniDashboard className="border border-burgundy/10 !shadow-[0_30px_60px_-24px_rgba(58,6,22,0.35)]" />,
  },
];

export default function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 65%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <section id="how-it-works" className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="How It Works"
          title={
            <>
              From registration to daily operations in <span className="text-gradient">three steps</span>
            </>
          }
          description="A clear path to bringing your institution onto one connected platform."
        />

        <div ref={ref} className="relative mt-20">
          {/* progress line */}
          <div className="absolute top-2 bottom-2 left-[1.45rem] w-px bg-burgundy/10 lg:left-1/2">
            <motion.div style={{ scaleY: progress }} className="h-full origin-top bg-gradient-to-b from-maroon via-gold to-gold" />
          </div>

          <div className="space-y-16 lg:space-y-24">
            {STEPS.map((s, i) => {
              const flip = i % 2 === 1;
              return (
                <div key={s.n} className="relative grid items-center gap-8 pl-16 lg:grid-cols-2 lg:gap-24 lg:pl-0">
                  {/* node */}
                  <motion.span
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, margin: "-120px" }}
                    transition={{ type: "spring", stiffness: 220, damping: 16 }}
                    className="absolute top-0 left-0 z-10 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-maroon to-burgundy font-display text-sm font-bold text-white shadow-lg shadow-maroon/30 lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2"
                  >
                    {s.n}
                  </motion.span>

                  <motion.div
                    initial={{ opacity: 0, x: flip ? 40 : -40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(flip && "lg:order-2")}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-[#a77d14]">
                      <s.icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-5 text-2xl font-bold text-ink sm:text-3xl">{s.title}</h3>
                    <p className="mt-3 max-w-md text-base leading-relaxed text-ink/60">{s.desc}</p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 40, scale: 0.96 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className={cn("mx-auto w-full max-w-md", flip && "lg:order-1")}
                  >
                    {s.visual}
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
