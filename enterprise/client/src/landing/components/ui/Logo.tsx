import { cn } from "../../utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-9 w-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id="rz-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A51C48" />
          <stop offset="1" stopColor="#720D2C" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#rz-logo-g)" />
      <path
        d="M10 24V8h7a5 5 0 0 1 0 10h-7"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M17 18l6 6" stroke="#D5A53B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="8" r="2" fill="#D5A53B" />
    </svg>
  );
}

export default function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.35rem] font-bold tracking-tight",
          light ? "text-white" : "text-burgundy",
        )}
      >
        Ricoz<span className="text-gold">Edu</span>
      </span>
    </span>
  );
}
