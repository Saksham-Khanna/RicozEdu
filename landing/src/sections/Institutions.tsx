import { motion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import SectionHeading from "../components/ui/SectionHeading";
import { cn } from "../utils/cn";

/* ------------------------------ Illustrations ------------------------------ */

const bob: Variants = { rest: { y: 0 }, hover: { y: -5, transition: { duration: 0.5 } } };
const spin: Variants = { rest: { rotate: 0 }, hover: { rotate: 25, transition: { duration: 0.8 } } };
const wave: Variants = {
  rest: { scaleX: 1 },
  hover: { scaleX: [1, 0.7, 1, 0.8, 1], transition: { duration: 1.2 } },
};

function SchoolArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden>
      <motion.g variants={spin} style={{ transformOrigin: "40px 34px" }}>
        <circle cx="40" cy="34" r="14" fill="#D5A53B" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="40" y1="34" x2="40" y2="12" stroke="#D5A53B" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 40 34)`} />
        ))}
      </motion.g>
      <ellipse cx="120" cy="138" rx="105" ry="6" fill="#720D2C" opacity=".12" />
      {/* tree */}
      <rect x="203" y="102" width="5" height="34" fill="#720D2C" opacity=".6" />
      <motion.circle variants={bob} cx="205" cy="94" r="17" fill="#A51C48" opacity=".75" />
      {/* building */}
      <rect x="52" y="68" width="124" height="68" rx="3" fill="#fff" />
      <rect x="52" y="68" width="124" height="9" fill="#F0E3C1" />
      <path d="M42 70 L114 34 L186 70 Z" fill="#720D2C" />
      <circle cx="114" cy="56" r="6" fill="#D5A53B" />
      <rect x="99" y="102" width="30" height="34" rx="3" fill="#A51C48" />
      <circle cx="123" cy="120" r="1.8" fill="#D5A53B" />
      {[64, 148].map((x) =>
        [86, 108].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="20" height="14" rx="2" fill="#D5A53B" opacity=".85" />),
      )}
      <rect x="113" y="14" width="2" height="22" fill="#720D2C" />
      <motion.path variants={wave} style={{ transformOrigin: "115px 20px" }} d="M115 14 L135 20 L115 26 Z" fill="#D5A53B" />
    </svg>
  );
}

function CollegeArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden>
      <ellipse cx="120" cy="140" rx="108" ry="6" fill="#720D2C" opacity=".14" />
      {/* steps */}
      <rect x="40" y="128" width="160" height="9" rx="2" fill="#fff" />
      <rect x="48" y="119" width="144" height="9" rx="2" fill="#fff" opacity=".85" />
      {/* pediment */}
      <path d="M44 56 L120 24 L196 56 Z" fill="#A51C48" />
      <circle cx="120" cy="43" r="7" fill="#fff" />
      <path d="M120 38v5l3.5 2.5" stroke="#720D2C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <rect x="44" y="56" width="152" height="9" fill="#720D2C" />
      {[56, 80, 104, 128, 152, 176].map((x) => (
        <rect key={x} x={x} y="65" width="9" height="54" fill="#fff" />
      ))}
      <rect x="48" y="62" width="144" height="3" fill="#D5A53B" />
      {/* books */}
      <motion.g variants={bob}>
        <rect x="196" y="104" width="30" height="7" rx="1.5" fill="#D5A53B" />
        <rect x="199" y="97" width="26" height="7" rx="1.5" fill="#720D2C" />
        <rect x="197" y="90" width="28" height="7" rx="1.5" fill="#A51C48" />
      </motion.g>
      <motion.g variants={spin} style={{ transformOrigin: "26px 64px" }}>
        <path d="M14 70 L26 62 L38 70 L26 78 Z" fill="#720D2C" />
        <path d="M20 74 v7 q6 4 12 0 v-7" fill="#A51C48" />
        <line x1="38" y1="70" x2="38" y2="82" stroke="#D5A53B" strokeWidth="2" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

function UniversityArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden>
      {[
        [30, 26],
        [208, 40],
        [190, 16],
        [58, 54],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill="#F4E6BF" opacity=".8" />
      ))}
      <ellipse cx="120" cy="140" rx="110" ry="6" fill="#000" opacity=".25" />
      {/* wings */}
      <rect x="22" y="90" width="64" height="46" rx="2" fill="#F5F2F3" />
      <rect x="154" y="90" width="64" height="46" rx="2" fill="#F5F2F3" />
      <rect x="22" y="84" width="64" height="8" fill="#D5A53B" />
      <rect x="154" y="84" width="64" height="8" fill="#D5A53B" />
      {[34, 56, 166, 188].map((x) => (
        <rect key={x} x={x} y="102" width="12" height="20" rx="6" fill="#A51C48" opacity=".85" />
      ))}
      {/* center */}
      <rect x="84" y="62" width="72" height="74" rx="2" fill="#fff" />
      <path d="M78 64 L120 44 L162 64 Z" fill="#D5A53B" />
      {[92, 106, 120, 134, 148].map((x) => (
        <rect key={x} x={x - 3} y="68" width="6" height="52" fill="#E9DDE1" />
      ))}
      <rect x="104" y="110" width="32" height="26" rx="16" fill="#720D2C" />
      {/* dome */}
      <motion.g variants={bob}>
        <path d="M96 44 A24 24 0 0 1 144 44 Z" fill="#fff" />
        <path d="M104 44 A16 16 0 0 1 136 44 Z" fill="#D5A53B" opacity=".5" />
        <rect x="119" y="10" width="2" height="12" fill="#F4E6BF" />
        <path d="M121 10 l11 3 -11 3z" fill="#D5A53B" />
      </motion.g>
    </svg>
  );
}

function CoachingArt() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden>
      <ellipse cx="120" cy="140" rx="106" ry="6" fill="#25212A" opacity=".12" />
      {/* board */}
      <rect x="34" y="20" width="136" height="88" rx="8" fill="#fff" stroke="#720D2C" strokeWidth="4" />
      <rect x="50" y="34" width="46" height="5" rx="2.5" fill="#720D2C" opacity=".8" />
      <rect x="50" y="45" width="30" height="4" rx="2" fill="#720D2C" opacity=".3" />
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.rect
          key={i}
          x={58 + i * 20}
          y={96 - (14 + i * 11)}
          width="12"
          height={14 + i * 11}
          rx="2"
          fill={i === 4 ? "#D5A53B" : "#A51C48"}
          opacity={i === 4 ? 1 : 0.5 + i * 0.1}
          variants={{ rest: { scaleY: 1 }, hover: { scaleY: [1, 1.12, 1], transition: { delay: i * 0.08, duration: 0.7 } } }}
          style={{ transformOrigin: `${64 + i * 20}px 96px` }}
        />
      ))}
      <path d="M58 76 L98 62 L118 56 L138 38" fill="none" stroke="#720D2C" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 5" />
      {/* stand */}
      <rect x="96" y="108" width="8" height="22" fill="#720D2C" opacity=".6" />
      <rect x="76" y="128" width="48" height="6" rx="3" fill="#720D2C" opacity=".6" />
      {/* badge */}
      <motion.g variants={bob}>
        <circle cx="200" cy="56" r="24" fill="#D5A53B" />
        <circle cx="200" cy="56" r="18" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 3" />
        <path d="M200 44 l3.8 8 8.6 1.2 -6.2 6 1.5 8.6 -7.7 -4.1 -7.7 4.1 1.5 -8.6 -6.2 -6 8.6 -1.2z" fill="#fff" />
        <path d="M190 76 l-4 20 14 -7 14 7 -4 -20" fill="#A51C48" />
      </motion.g>
      <motion.g variants={spin} style={{ transformOrigin: "196px 120px" }}>
        <rect x="182" y="116" width="46" height="6" rx="3" fill="#720D2C" transform="rotate(-20 205 119)" />
        <path d="M226 106 l6 -3 -2 7z" fill="#D5A53B" transform="translate(-4 4)" />
      </motion.g>
    </svg>
  );
}

/* --------------------------------- Section --------------------------------- */

const ITEMS = [
  {
    title: "Schools",
    desc: "Organize classes and sections, track daily attendance, publish results and keep parents informed.",
    tags: ["Classes", "Attendance", "Parents"],
    panel: "from-[#fcf1d6] to-[#f4dca0]",
    Art: SchoolArt,
    dark: false,
  },
  {
    title: "Colleges",
    desc: "Manage departments, programs and courses with clear academic structure and teacher assignments.",
    tags: ["Departments", "Courses", "Exams"],
    panel: "from-[#fae4ea] to-[#efb7c8]",
    Art: CollegeArt,
    dark: false,
  },
  {
    title: "Universities",
    desc: "Coordinate multiple departments, large student bodies and layered administrative roles in one place.",
    tags: ["Multi-department", "Roles", "Reports"],
    panel: "from-burgundy to-burgundy-deep",
    Art: UniversityArt,
    dark: true,
  },
  {
    title: "Coaching Institutes",
    desc: "Run batches, share learning materials, assign practice work and follow every learner's progress.",
    tags: ["Batches", "Materials", "Progress"],
    panel: "from-[#efeaf1] to-[#d8cfde]",
    Art: CoachingArt,
    dark: false,
  },
];

export default function Institutions() {
  return (
    <section id="solutions" className="relative bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Solutions"
          title={
            <>
              One platform, shaped for <span className="text-gradient">every kind of institution</span>
            </>
          }
          description="Whatever the size or structure of your institution, RicozEdu brings its academic operations into a single connected workspace."
        />

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map((it, i) => (
            <motion.article
              key={it.title}
              initial="rest"
              whileHover="hover"
              animate="rest"
              className="group"
            >
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -8 }}
                className="flex h-full flex-col overflow-hidden rounded-3xl border border-burgundy/10 bg-white shadow-[0_2px_0_rgba(114,13,44,0.03)] transition-shadow duration-500 hover:shadow-[0_30px_60px_-24px_rgba(58,6,22,0.35)]"
              >
                <div className={cn("relative h-44 overflow-hidden bg-gradient-to-br p-5", it.panel)}>
                  <div
                    className={cn(
                      "absolute -top-10 -right-10 h-36 w-36 rounded-full blur-2xl",
                      it.dark ? "bg-gold/30" : "bg-white/60",
                    )}
                  />
                  <div className="relative h-full">
                    <it.Art />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-ink">{it.title}</h3>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-burgundy/[0.06] text-burgundy transition-all duration-300 group-hover:bg-burgundy group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                  <p className="mt-3 flex-1 text-[0.92rem] leading-relaxed text-ink/60">{it.desc}</p>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {it.tags.map((t) => (
                      <span key={t} className="rounded-full bg-soft px-2.5 py-1 text-[0.7rem] font-medium text-ink/60">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
