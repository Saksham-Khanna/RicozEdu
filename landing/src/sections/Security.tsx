import { useState } from "react";
import { motion } from "motion/react";
import { Fingerprint, LayoutGrid, Lock, ShieldCheck, UserCheck, Database } from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import { cn } from "../utils/cn";

const ITEMS = [
  {
    icon: Fingerprint,
    title: "Secure Authentication",
    desc: "Every user signs in before reaching their workspace, so access always starts with identity.",
  },
  {
    icon: UserCheck,
    title: "Role-Based Permissions",
    desc: "What a person can see and do depends on their role — from super admin to parent.",
  },
  {
    icon: Database,
    title: "Institution Data Isolation",
    desc: "Institution records are separated, so one institution's data stays within its own workspace.",
  },
  {
    icon: LayoutGrid,
    title: "Controlled Module Access",
    desc: "Modules can be enabled or restricted so people only work with the areas relevant to them.",
  },
];

function Toggle({ label, initial }: { label: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button
      onClick={() => setOn((o) => !o)}
      aria-pressed={on}
      className="flex items-center justify-between rounded-xl bg-white/[0.07] px-3 py-2.5 text-left text-[0.78rem] font-medium text-white/80 ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]"
    >
      {label}
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-gold" : "bg-white/20")}>
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow"
          style={{ left: on ? 18 : 2 }}
        />
      </span>
    </button>
  );
}

function SecurityVisual() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-burgundy-deep via-[#4b0a1f] to-burgundy p-5 shadow-[0_40px_80px_-30px_rgba(58,6,22,0.7)] sm:p-7">
      <div className="bg-grid-light pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />

      {/* sign-in */}
      <div className="relative flex items-center gap-3 rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-burgundy-deep">
          <Lock className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-semibold text-white">Sign in</p>
          <div className="mt-1.5 flex gap-1.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.span
                key={i}
                className="h-2 w-2 rounded-full bg-gold-soft"
                initial={{ scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 + i * 0.09, type: "spring" }}
              />
            ))}
          </div>
        </div>
        <motion.span
          initial={{ opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.3, type: "spring" }}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"
        >
          <ShieldCheck className="h-4 w-4" />
        </motion.span>
      </div>

      {/* isolation */}
      <div className="relative mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-3">
        {["Institution A", "Institution B"].map((n, i) => (
          <motion.div
            key={n}
            initial={{ opacity: 0, x: i ? 24 : -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 + i * 0.15, duration: 0.7 }}
            className={cn("rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10", i && "order-3")}
          >
            <p className="text-[0.7rem] font-semibold text-gold-soft">{n}</p>
            <div className="mt-3 space-y-2">
              {[70, 45, 85].map((w, k) => (
                <motion.div
                  key={k}
                  className="h-1.5 rounded-full bg-white/25"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${w}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.7 + k * 0.12, duration: 0.9 }}
                />
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1 text-[0.6rem] text-white/50">
              <Lock className="h-3 w-3" /> Separate records
            </p>
          </motion.div>
        ))}
        <div className="order-2 flex flex-col items-center justify-center gap-2">
          <span className="h-full min-h-6 w-px border-l border-dashed border-gold/50" />
          <motion.span
            animate={{ boxShadow: ["0 0 0 0 rgba(213,165,59,0.5)", "0 0 0 12px rgba(213,165,59,0)"] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-burgundy-deep"
          >
            <ShieldCheck className="h-4 w-4" />
          </motion.span>
          <span className="h-full min-h-6 w-px border-l border-dashed border-gold/50" />
        </div>
      </div>

      {/* modules */}
      <div className="relative mt-4">
        <p className="mb-2 text-[0.65rem] font-semibold tracking-wider text-white/50 uppercase">Module access · try it</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Toggle label="Attendance" initial />
          <Toggle label="Examinations" initial />
          <Toggle label="Reports" initial={false} />
        </div>
      </div>
    </div>
  );
}

export default function Security() {
  return (
    <section id="security" className="relative overflow-hidden bg-soft py-24 sm:py-32">
      <div className="bg-grid mask-radial pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Security"
            title={
              <>
                Access control built into <span className="text-gradient">how RicozEdu works</span>
              </>
            }
            description="Institutional data deserves thoughtful boundaries. RicozEdu is structured around authentication, roles, and separation between institutions."
          />
          <div className="mt-10 space-y-4">
            {ITEMS.map((it, i) => (
              <Reveal key={it.title} delay={i * 0.08}>
                <motion.div
                  whileHover={{ x: 6 }}
                  className="group flex gap-4 rounded-2xl border border-burgundy/10 bg-white p-4 transition-shadow hover:shadow-[0_20px_40px_-22px_rgba(58,6,22,0.4)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-maroon to-burgundy text-white shadow-lg shadow-maroon/20 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
                    <it.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-ink">{it.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/60">{it.desc}</p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal delay={0.15}>
          <SecurityVisual />
          <p className="mt-4 text-center text-xs text-ink/40">Illustrative visual · not a representation of real data.</p>
        </Reveal>
      </div>
    </section>
  );
}
