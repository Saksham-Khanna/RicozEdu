import { cn } from "../../utils/cn";

const TONES = [
  "from-burgundy to-maroon text-white",
  "from-gold to-[#e9c066] text-burgundy-deep",
  "from-maroon to-[#d1476f] text-white",
  "from-ink to-[#4a4350] text-white",
  "from-[#c98d1c] to-gold text-white",
];

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Avatar({
  name,
  className,
  tone,
}: {
  name: string;
  className?: string;
  tone?: number;
}) {
  const idx = tone ?? (name.charCodeAt(0) + name.length) % TONES.length;
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[0.65rem] font-bold ring-2 ring-white",
        TONES[idx],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
