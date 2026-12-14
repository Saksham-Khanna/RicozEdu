import type { ReactNode } from "react";
import { motion } from "motion/react";
import { EASE } from "../../config/site";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  className?: string;
}

/** Scroll-triggered fade + rise. Honors reduced motion via <MotionConfig reducedMotion="user">. */
export default function Reveal({ children, delay = 0, y = 28, x = 0, className }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.75, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
