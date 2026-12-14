import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { Award, BookOpenCheck, CheckCircle2, GraduationCap, Sparkles } from "lucide-react";
import type { MouseEvent } from "react";
import Button from "../components/ui/Button";
import DashboardMockup, { FloatChip } from "../components/mockups/DashboardMockup";
import { ROUTES, BRAND, EASE } from "../config/site";
import { useSectionNav } from "../hooks/useSectionNav";
import { useFinePointer } from "../hooks/useFinePointer";

const lineVariants = {
  hidden: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

export default function Hero() {
  const goTo = useSectionNav();
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const tilt = fine && !reduce;

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-1, 1], [-5, 5]), { stiffness: 70, damping: 18 });
  const rotX = useSpring(useTransform(my, [-1, 1], [4, -4]), { stiffness: 70, damping: 18 });

  const { scrollY } = useScroll();
  const orbY1 = useTransform(scrollY, [0, 700], [0, 140]);
  const orbY2 = useTransform(scrollY, [0, 700], [0, -90]);

  const onMove = (e: MouseEvent<HTMLElement>) => {
    if (!tilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <section
      id="home"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative isolate overflow-hidden bg-gradient-to-b from-[#fbf7f8] via-white to-white pt-28 pb-20 sm:pt-36 lg:pb-28"
    >
      {/* background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-70" />
        <motion.div
          style={{ y: orbY1 }}
          className="absolute -top-32 -right-24 h-[34rem] w-[34rem] rounded-full bg-gradient-to-br from-maroon/25 to-burgundy/5 blur-3xl"
        />
        <motion.div
          style={{ y: orbY2 }}
          className="absolute top-40 -left-32 h-[26rem] w-[26rem] rounded-full bg-gold/20 blur-3xl"
        />
        <div className="animate-float-slow absolute top-44 left-[46%] hidden h-14 w-14 items-center justify-center rounded-2xl border border-burgundy/10 bg-white/70 text-gold shadow-lg backdrop-blur lg:flex">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div
          className="animate-float absolute bottom-24 left-[6%] hidden h-12 w-12 items-center justify-center rounded-2xl border border-burgundy/10 bg-white/70 text-maroon shadow-lg backdrop-blur lg:flex"
          style={{ animationDelay: "-3s" }}
        >
          <BookOpenCheck className="h-5 w-5" />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.12fr] lg:gap-8">
        {/* copy */}
        <div className="relative">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-burgundy/10 bg-white/80 py-1.5 pr-4 pl-2 text-xs font-semibold text-burgundy shadow-sm backdrop-blur"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-gold to-[#e9c066] text-burgundy-deep">
              <Sparkles className="h-3 w-3" />
            </span>
            {BRAND.tagline}
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.13, delayChildren: 0.2 } } }}
            className="mt-6 text-[2.6rem] leading-[1.02] font-extrabold text-ink sm:text-6xl xl:text-[4.4rem]"
          >
            <motion.span variants={lineVariants} className="block">
              One Platform.
            </motion.span>
            <motion.span variants={lineVariants} className="block">
              Every Institution.
            </motion.span>
            <motion.span variants={lineVariants} className="text-gradient block pb-2">
              Smarter Education Management.
            </motion.span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.7 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-ink/65 sm:text-lg"
          >
            Manage students, teachers, attendance, examinations, assignments and academic operations through one
            connected education management platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.7 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <Button variant="outline" size="lg" onClick={() => goTo("features")}>
              Explore Features
            </Button>
            <Button to={ROUTES.getStarted} size="lg" arrow>
              Get Started
            </Button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.05, duration: 0.8 }}
            className="mt-9 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink/50"
          >
            <span className="font-semibold text-ink/70">Built for</span>
            {["Schools", "Colleges", "Universities", "Coaching Institutes"].map((t, i) => (
              <span key={t} className="flex items-center gap-3">
                {i > 0 && <span className="h-1 w-1 rounded-full bg-gold" />}
                {t}
              </span>
            ))}
          </motion.p>
        </div>

        {/* visual */}
        <div className="relative lg:pl-4" style={{ perspective: 1600 }}>
          <div className="absolute inset-x-6 top-10 -bottom-6 -z-10 rounded-[2rem] bg-gradient-to-br from-maroon/30 via-burgundy/15 to-gold/30 blur-3xl" />
          <motion.div
            initial={{ opacity: 0, y: 60, rotateX: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
          >
            <motion.div
              style={tilt ? { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" } : undefined}
              className="relative"
            >
              <div className="animate-float-slow">
                <DashboardMockup />
              </div>
              <FloatChip
                icon={CheckCircle2}
                title="Attendance marked"
                sub="Grade 8-B · Sample"
                className="top-16 -right-1 hidden sm:block lg:-right-8"
                delay={1.5}
              />
              <FloatChip
                icon={Award}
                tone="gold"
                title="Results published"
                sub="Term 1 · Sample"
                className="-bottom-6 left-4 hidden sm:block lg:-left-8"
                delay={1.8}
              />
            </motion.div>
          </motion.div>
          <p className="mt-8 text-center text-[0.7rem] text-ink/40 sm:mt-10">
            Illustrative interface using sample data.
          </p>
        </div>
      </div>
    </section>
  );
}
