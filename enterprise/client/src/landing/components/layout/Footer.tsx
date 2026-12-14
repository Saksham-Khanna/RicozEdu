import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import Logo from "../ui/Logo";
import { BRAND, NAV_LINKS, ROUTES } from "../../config/site";
import { useSectionNav } from "../../hooks/useSectionNav";

const FEATURE_LINKS = [
  "Student Management",
  "Teacher Management",
  "Departments & Courses",
  "Attendance",
  "Examinations & Results",
  "Assignments & Submissions",
  "Learning Materials",
  "Reports & Analytics",
  "Notifications",
];

const linkCls = "text-sm text-white/60 transition-colors hover:text-gold";

export default function Footer() {
  const goTo = useSectionNav();
  return (
    <footer id="contact" className="relative overflow-hidden bg-burgundy-deep text-white">
      <div className="bg-grid-light mask-fade-b pointer-events-none absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-80 w-[40rem] rounded-full bg-maroon/30 blur-[120px]" />
      <div className="relative mx-auto max-w-7xl px-5 pt-20 pb-10 sm:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1.1fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">{BRAND.description}</p>
            <p className="font-display mt-6 text-lg font-bold">
              <span className="text-gradient-gold">{BRAND.slogan}</span>
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold tracking-wider text-white uppercase">Navigate</h4>
            <ul className="mt-5 space-y-3">
              {NAV_LINKS.map((l) => (
                <li key={l.id}>
                  <button onClick={() => goTo(l.id)} className={linkCls}>
                    {l.label}
                  </button>
                </li>
              ))}
              <li>
                <Link to={ROUTES.login} className={linkCls}>
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold tracking-wider text-white uppercase">Features</h4>
            <ul className="mt-5 space-y-3">
              {FEATURE_LINKS.map((f) => (
                <li key={f}>
                  <button onClick={() => goTo("features")} className={linkCls}>
                    {f}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold tracking-wider text-white uppercase">Contact</h4>
            {/* PLACEHOLDER — replace with real contact details when available */}
            <div className="mt-5 rounded-2xl border border-dashed border-white/20 bg-white/[0.04] p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-gold">
                <Mail className="h-4 w-4" />
              </span>
              <p className="mt-3 text-sm font-medium text-white/80">Contact details coming soon</p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">
                [Placeholder] Email, phone and address will be added here.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/45 sm:flex-row">
          <p>© {new Date().getFullYear()} RicozEdu. All rights reserved.</p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
