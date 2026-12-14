import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Menu, X } from "lucide-react";
import Logo from "../ui/Logo";
import Button from "../ui/Button";
import { NAV_LINKS, ROUTES, SECTION_IDS } from "../../config/site";
import { useSectionNav } from "../../hooks/useSectionNav";
import { useActiveSection } from "../../hooks/useActiveSection";
import { cn } from "../../utils/cn";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const { pathname } = useLocation();
  const goTo = useSectionNav();
  const active = useActiveSection(SECTION_IDS, pathname === "/");

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const handle = (id: string) => {
    setOpen(false);
    goTo(id);
  };

  // Map "contact"-style ids to the nav highlight.
  const current = pathname === "/" ? active : "";

  return (
    <>
      <motion.div
        style={{ scaleX: progress }}
        className="fixed top-0 right-0 left-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-burgundy via-maroon to-gold"
      />
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
        <motion.nav
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "mx-auto flex h-16 max-w-7xl items-center justify-between rounded-2xl px-4 transition-all duration-500 sm:px-6",
            scrolled || open
              ? "border border-burgundy/10 bg-white/80 shadow-[0_12px_40px_-16px_rgba(58,6,22,0.35)] backdrop-blur-xl"
              : "border border-transparent bg-transparent",
          )}
        >
          <button onClick={() => handle("home")} aria-label="RicozEdu home" className="rounded-lg">
            <Logo />
          </button>

          <ul className="hidden items-center gap-1 lg:flex" onMouseLeave={() => setHovered(null)}>
            {NAV_LINKS.map((l) => (
              <li key={l.id} className="relative">
                <button
                  onClick={() => handle(l.id)}
                  onMouseEnter={() => setHovered(l.id)}
                  className={cn(
                    "relative z-10 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                    current === l.id ? "text-burgundy" : "text-ink/65 hover:text-burgundy",
                  )}
                >
                  {hovered === l.id && (
                    <motion.span
                      layoutId="nav-hover"
                      className="absolute inset-0 -z-10 rounded-lg bg-burgundy/[0.06]"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  {l.label}
                  {current === l.id && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute right-4 -bottom-0.5 left-4 h-[2px] rounded-full bg-gold"
                    />
                  )}
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              to={ROUTES.login}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-burgundy transition-colors hover:bg-burgundy/[0.06]"
            >
              Login
            </Link>
            <Button to={ROUTES.getStarted} size="sm" arrow>
              Get Started
            </Button>
          </div>

          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl text-burgundy transition-colors hover:bg-burgundy/[0.06] lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </motion.nav>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="mx-auto mt-2 max-w-7xl rounded-2xl border border-burgundy/10 bg-white/95 p-3 shadow-[0_24px_60px_-20px_rgba(58,6,22,0.4)] backdrop-blur-xl lg:hidden"
            >
              <ul className="space-y-1">
                {NAV_LINKS.map((l, i) => (
                  <motion.li
                    key={l.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * i }}
                  >
                    <button
                      onClick={() => handle(l.id)}
                      className={cn(
                        "w-full rounded-xl px-4 py-3 text-left text-[0.95rem] font-medium transition-colors",
                        current === l.id ? "bg-burgundy/[0.06] text-burgundy" : "text-ink/75 hover:bg-burgundy/[0.04]",
                      )}
                    >
                      {l.label}
                    </button>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-burgundy/10 pt-3">
                <Button to={ROUTES.login} variant="outline" size="sm">
                  Login
                </Button>
                <Button to={ROUTES.getStarted} size="sm">
                  Get Started
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
