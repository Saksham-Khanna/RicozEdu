import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "../../utils/cn";

const MotionLink = motion.create(Link);

type Variant = "primary" | "gold" | "outline" | "outlineLight" | "white";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-br from-maroon to-burgundy text-white shadow-[0_12px_30px_-10px_rgba(114,13,44,0.75)] hover:shadow-[0_18px_40px_-10px_rgba(114,13,44,0.85)]",
  gold: "bg-gradient-to-br from-[#e9c066] to-gold text-burgundy-deep shadow-[0_12px_30px_-10px_rgba(213,165,59,0.8)] hover:shadow-[0_18px_40px_-10px_rgba(213,165,59,0.9)]",
  outline:
    "border border-burgundy/20 bg-white/70 text-burgundy backdrop-blur hover:border-burgundy/50 hover:bg-white",
  outlineLight: "border border-white/25 text-white hover:bg-white/10 hover:border-white/50",
  white: "bg-white text-burgundy shadow-[0_12px_30px_-12px_rgba(0,0,0,0.5)] hover:bg-gold-soft",
};

const sizes = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

interface ButtonProps {
  children: ReactNode;
  to?: string;
  onClick?: () => void;
  variant?: Variant;
  size?: keyof typeof sizes;
  arrow?: boolean;
  className?: string;
}

export default function Button({
  children,
  to,
  onClick,
  variant = "primary",
  size = "md",
  arrow = false,
  className,
}: ButtonProps) {
  const cls = cn(
    "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl font-semibold whitespace-nowrap transition-[box-shadow,background-color,border-color] duration-300",
    variants[variant],
    sizes[size],
    className,
  );
  const inner = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative">{children}</span>
      {arrow && (
        <ArrowRight className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
      )}
    </>
  );
  const motionProps = { whileHover: { y: -2 }, whileTap: { scale: 0.97 } };

  if (to) {
    return (
      <MotionLink to={to} className={cls} {...motionProps}>
        {inner}
      </MotionLink>
    );
  }
  return (
    <motion.button type="button" onClick={onClick} className={cls} {...motionProps}>
      {inner}
    </motion.button>
  );
}
