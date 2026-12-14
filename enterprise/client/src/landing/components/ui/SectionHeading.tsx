import type { ReactNode } from "react";
import { cn } from "../../utils/cn";
import Reveal from "./Reveal";

interface Props {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  light?: boolean;
  className?: string;
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  light = false,
  className,
}: Props) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "text-left", "max-w-3xl", className)}>
      <Reveal>
        <span
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-[0.14em] uppercase",
            light
              ? "border-white/15 bg-white/5 text-gold"
              : "border-burgundy/10 bg-burgundy/[0.04] text-maroon",
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          {eyebrow}
        </span>
      </Reveal>
      <Reveal delay={0.08}>
        <h2
          className={cn(
            "mt-5 text-[2.1rem] leading-[1.08] font-bold sm:text-5xl",
            light ? "text-white" : "text-ink",
          )}
        >
          {title}
        </h2>
      </Reveal>
      {description && (
        <Reveal delay={0.16}>
          <p className={cn("mt-5 text-base leading-relaxed sm:text-lg", light ? "text-white/70" : "text-ink/65")}>
            {description}
          </p>
        </Reveal>
      )}
    </div>
  );
}
