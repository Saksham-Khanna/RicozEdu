"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, Search, X } from "lucide-react";
import { ApiClientError, type Meta } from "@/lib/api";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------------- Buttons ---------------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
};
export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...p }: BtnProps) {
  const v = {
    primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm",
    secondary: "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 shadow-sm",
    ghost: "text-zinc-600 hover:bg-zinc-100",
    danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  }[variant];
  const s = size === "sm" ? "h-8 px-3 text-xs gap-1.5" : "h-9 px-3.5 text-sm gap-2";
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50", v, s, className)}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/* ---------------- Form controls ---------------- */
const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 placeholder:text-zinc-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-zinc-50";

export function Field({ label, error, hint, required, children }: { label?: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-xs font-medium text-zinc-600">
          {label}
          {required && <span className="text-brand-600"> *</span>}
        </span>
      )}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-zinc-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Input({ label, error, hint, className, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint} required={p.required}>
      <input {...p} className={cx(inputCls, error && "border-red-300", className)} />
    </Field>
  );
}

export function Select({ label, error, options, placeholder, className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; options: { value: string | number; label: string }[]; placeholder?: string }) {
  return (
    <Field label={label} error={error} required={p.required}>
      <select {...p} className={cx(inputCls, "pr-8", error && "border-red-300", className)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Textarea({ label, error, hint, className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint} required={p.required}>
      <textarea rows={3} {...p} className={cx(inputCls, error && "border-red-300", className)} />
    </Field>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="Search" className={cx(inputCls, "pl-9")} />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, placeholder, label }: { value: string; onChange: (v: string) => void; options: { value: string | number; label: string }[]; placeholder: string; label?: string }) {
  return (
    <select aria-label={label ?? placeholder} value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, "w-auto min-w-36 pr-8")}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/* ---------------- Layout atoms ---------------- */
export function Card({ children, className, title, action, padded = true }: { children: ReactNode; className?: string; title?: string; action?: ReactNode; padded?: boolean }) {
  return (
    <section className={cx("rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold text-zinc-800">{title}</h2>}
          {action}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-zinc-500">{label}</p>
        {icon && <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-700">{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-400">{sub}</p>}
    </div>
  );
}

const tones: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/15",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  brand: "bg-brand-50 text-brand-700 ring-brand-600/15",
  grey: "bg-zinc-100 text-zinc-600 ring-zinc-500/10",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/15",
};
export function statusTone(s: string): keyof typeof tones {
  if (["active", "present", "published", "graded", "completed", "enrolled", "premium", "A+", "A", "B+", "submitted"].includes(s)) return "green";
  if (["late", "pending", "scheduled", "trial", "in_progress", "on_leave", "draft", "standard", "B", "C", "quiz"].includes(s)) return "amber";
  if (["absent", "suspended", "inactive", "resigned", "dropped", "F", "D"].includes(s)) return "red";
  if (["graduated", "midterm", "final"].includes(s)) return "blue";
  return "grey";
}
export function Badge({ children, tone, status }: { children: ReactNode; tone?: keyof typeof tones; status?: string }) {
  const t = tone ?? (status ? statusTone(status) : "grey");
  return <span className={cx("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset", tones[t])}>{children}</span>;
}

export function Avatar({ name, size = 8 }: { name: string; size?: 7 | 8 | 10 | 12 }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const dim = { 7: "h-7 w-7 text-[11px]", 8: "h-8 w-8 text-xs", 10: "h-10 w-10 text-sm", 12: "h-12 w-12 text-base" }[size];
  return <span className={cx("inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800", dim)}>{initials}</span>;
}

export function ProgressBar({ value, tone = "brand" }: { value: number; tone?: "brand" | "green" | "amber" | "red" }) {
  const color = { brand: "bg-brand-600", green: "bg-emerald-500", amber: "bg-amber-500", red: "bg-red-500" }[tone];
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full", color)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
export const pctTone = (v: number | null | undefined, threshold = 75): "green" | "amber" | "red" => (v == null ? "amber" : v >= threshold ? "green" : v >= threshold - 15 ? "amber" : "red");

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-md bg-zinc-100", className)} />;
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">{icon ?? <Inbox className="h-5 w-5" />}</div>
      <p className="text-sm font-medium text-zinc-800">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-zinc-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-zinc-800">Something went wrong</p>
      <p className="mt-1 text-sm text-zinc-500">{message}</p>
      {onRetry && (
        <Button className="mt-4" variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: { value: string; label: string; count?: number }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-zinc-200">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            value === t.value ? "border-brand-700 text-brand-700" : "border-transparent text-zinc-500 hover:text-zinc-800",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-600">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, description, children, size = "md" }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; size?: "sm" | "md" | "lg" | "xl" }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-900/40 p-4 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx("animate-in my-auto w-full rounded-xl bg-white shadow-2xl", w)}>
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-zinc-500">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- Schema-driven forms ---------------- */
export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "date" | "number" | "time" | "textarea" | "select" | "checkbox" | "url" | "tel";
  options?: { value: string | number; label: string }[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  full?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Values = Record<string, any>;

function FormBody({ fields, initial, submitLabel, onClose, onSubmit }: { fields: FieldDef[]; initial: Values; submitLabel: string; onClose: () => void; onSubmit: (v: Values) => Promise<void> }) {
  const [values, setValues] = useState<Values>(() => {
    const v: Values = {};
    for (const f of fields) v[f.name] = initial[f.name] ?? (f.type === "checkbox" ? false : "");
    return v;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    for (const f of fields) {
      const v = values[f.name];
      if (f.required && f.type !== "checkbox" && String(v ?? "").trim() === "") local[f.name] = `${f.label} is required`;
      else if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) local[f.name] = "Enter a valid email address";
      else if (f.minLength && v && String(v).length < f.minLength) local[f.name] = `Must be at least ${f.minLength} characters`;
      else if (f.type === "number" && v !== "" && ((f.min !== undefined && Number(v) < f.min) || (f.max !== undefined && Number(v) > f.max))) local[f.name] = `Enter a value between ${f.min ?? "…"} and ${f.max ?? "…"}`;
    }
    setErrors(local);
    setFormError("");
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else setFormError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {formError && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const common = {
            name: f.name,
            label: f.label,
            required: f.required,
            error: errors[f.name],
            placeholder: f.placeholder,
            hint: f.hint,
          };
          const span = f.full || f.type === "textarea" ? "sm:col-span-2" : "";
          const set = (v: unknown) => setValues((x) => ({ ...x, [f.name]: v }));
          return (
            <div key={f.name} className={span}>
              {f.type === "textarea" ? (
                <Textarea {...common} value={values[f.name]} onChange={(e) => set(e.target.value)} />
              ) : f.type === "select" ? (
                <Select {...common} options={f.options ?? []} placeholder={f.required ? "Select…" : "None"} value={values[f.name]} onChange={(e) => set(e.target.value)} />
              ) : f.type === "checkbox" ? (
                <label className="flex items-center gap-2 pt-1 text-sm text-zinc-700">
                  <input type="checkbox" checked={!!values[f.name]} onChange={(e) => set(e.target.checked)} className="h-4 w-4 rounded border-zinc-300 accent-brand-700" />
                  {f.label}
                </label>
              ) : (
                <Input {...common} type={f.type ?? "text"} min={f.min} max={f.max} value={values[f.name]} onChange={(e) => set(e.target.value)} autoComplete="off" />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function FormModal({ open, title, description, fields, initial = {}, submitLabel = "Save", onClose, onSubmit, size = "md" }: { open: boolean; title: string; description?: string; fields: FieldDef[]; initial?: Values; submitLabel?: string; onClose: () => void; onSubmit: (v: Values) => Promise<void>; size?: "sm" | "md" | "lg" }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size={size}>
      <FormBody fields={fields} initial={initial} submitLabel={submitLabel} onClose={onClose} onSubmit={onSubmit} />
    </Modal>
  );
}

/* ---------------- Tables ---------------- */
export type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string; hideOnMobile?: boolean };

export function DataTable<T>({ columns, rows, loading, error, onRetry, empty, rowKey, onRowClick }: { columns: Column<T>[]; rows: T[]; loading?: boolean; error?: string | null; onRetry?: () => void; empty?: ReactNode; rowKey: (r: T) => string | number; onRowClick?: (r: T) => void }) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-100 text-xs font-medium uppercase tracking-wide text-zinc-500">
            {columns.map((c) => (
              <th key={c.header} className={cx("whitespace-nowrap px-5 py-3", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.header} className={cx("px-5 py-3.5", c.hideOnMobile && "hidden md:table-cell")}>
                      <Skeleton className="h-4 w-full max-w-[140px]" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((r) => (
                <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx("transition-colors hover:bg-zinc-50/70", onRowClick && "cursor-pointer")}>
                  {columns.map((c) => (
                    <td key={c.header} className={cx("px-5 py-3 align-middle text-zinc-700", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 && (empty ?? <EmptyState title="Nothing here yet" />)}
    </div>
  );
}

export function Pagination({ meta, onPage }: { meta?: Meta; onPage: (p: number) => void }) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
      <span>
        {from}–{to} of {meta.total}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="px-2">
          Page {meta.page} / {meta.pages}
        </span>
        <Button variant="secondary" size="sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)} aria-label="Next page">
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 border-b border-zinc-100 px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>;
}

export function KV({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-zinc-800">{value || "—"}</dd>
    </div>
  );
}
