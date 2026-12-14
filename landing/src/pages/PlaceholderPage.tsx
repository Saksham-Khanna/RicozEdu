import { motion } from "motion/react";
import { Construction } from "lucide-react";
import Button from "../components/ui/Button";
import { ROUTES } from "../config/site";

/**
 * Placeholder target for "Login" and "Get Started".
 * Replace these routes with the real auth / onboarding screens of the RicozEdu MERN app.
 */
export default function PlaceholderPage({ title, note }: { title: string; note: string }) {
  return (
    <main className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-gradient-to-b from-[#fbf7f8] to-white px-5 pt-32 pb-20">
      <div className="bg-grid mask-radial pointer-events-none absolute inset-0 opacity-60" />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="shadow-elev relative max-w-lg rounded-3xl border border-burgundy/10 bg-white p-10 text-center"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-maroon to-burgundy text-white">
          <Construction className="h-6 w-6" />
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.14em] text-maroon uppercase">Placeholder route</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">{title}</h1>
        <p className="mt-3 text-ink/60">{note}</p>
        <div className="mt-8 flex justify-center">
          <Button to={ROUTES.home} arrow>
            Back to home
          </Button>
        </div>
      </motion.div>
    </main>
  );
}
