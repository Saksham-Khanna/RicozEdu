import { motion } from "motion/react";
import { BookOpen, GraduationCap, Sparkles, Users } from "lucide-react";
import Button from "../components/ui/Button";
import Reveal from "../components/ui/Reveal";
import { ROUTES } from "../config/site";

const FLOATERS = [
  { Icon: GraduationCap, cls: "left-[8%] top-[18%]", d: "0s" },
  { Icon: BookOpen, cls: "right-[9%] top-[22%]", d: "-2s" },
  { Icon: Users, cls: "left-[14%] bottom-[16%]", d: "-4s" },
  { Icon: Sparkles, cls: "right-[14%] bottom-[18%]", d: "-1s" },
];

export default function FinalCTA() {
  return (
    <section className="bg-white px-3 py-16 sm:px-6 sm:py-24">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-burgundy via-[#8a1238] to-maroon px-6 py-20 text-center sm:rounded-[2.5rem] sm:px-12 sm:py-28">
          <div className="bg-grid-light mask-radial pointer-events-none absolute inset-0 opacity-80" />
          <motion.div
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-gold/30 blur-[90px]"
            animate={{ opacity: [0.5, 0.9, 0.5] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-burgundy-deep/60 blur-3xl" />

          {FLOATERS.map(({ Icon, cls, d }) => (
            <div
              key={cls}
              className={`animate-float pointer-events-none absolute hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-gold-soft backdrop-blur md:flex ${cls}`}
              style={{ animationDelay: d }}
            >
              <Icon className="h-6 w-6" />
            </div>
          ))}

          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-[2.2rem] leading-[1.06] font-extrabold text-white sm:text-5xl lg:text-6xl">
              Ready to Simplify <span className="text-gradient-gold">Education Management?</span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              Bring your institution's academic operations together with RicozEdu.
            </p>
            <div className="mt-10 flex justify-center">
              <Button to={ROUTES.getStarted} variant="gold" size="lg" arrow>
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
