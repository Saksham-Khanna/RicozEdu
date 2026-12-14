import { GraduationCap, ShieldCheck, Building2, BarChart3 } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-brand-900 p-10 text-brand-50 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="text-lg font-semibold tracking-tight">RicozEdu</span>
        </div>
        <div>
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">One platform for every institution you run.</h2>
          <p className="mt-3 max-w-md text-sm text-brand-200">
            Students, teachers, courses, attendance and examinations — connected, isolated per institution and secured by role.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-brand-100">
            <li className="flex items-center gap-3"><Building2 className="h-4 w-4 text-brand-300" /> Multi-tenant with strict data isolation</li>
            <li className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-brand-300" /> Role-based access for five user types</li>
            <li className="flex items-center gap-3"><BarChart3 className="h-4 w-4 text-brand-300" /> Live analytics from your own records</li>
          </ul>
        </div>
        <p className="text-xs text-brand-300">© {new Date().getFullYear()} RicozEdu</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
