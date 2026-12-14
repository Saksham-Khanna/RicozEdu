"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export class ApiClientError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Meta = { total: number; page: number; limit: number; pages: number; unread?: number } & Record<string, any>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(
  url: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<{ data: T; meta?: Meta }> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiClientError(0, "Network error. Check your connection and try again.");
  }
  let json: { success?: boolean; data?: T; meta?: Meta; error?: { message?: string; fields?: Record<string, string> } } = {};
  try {
    json = await res.json();
  } catch {
    /* non-JSON */
  }
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
  if (!res.ok || json.success === false) {
    throw new ApiClientError(res.status, json.error?.message ?? "Request failed", json.error?.fields);
  }
  return { data: json.data as T, meta: json.meta };
}

export const get = api;
export const post = <T = unknown>(url: string, body: unknown = {}) => api<T>(url, { method: "POST", body });
export const put = <T = unknown>(url: string, body: unknown) => api<T>(url, { method: "PUT", body });
export const patch = <T = unknown>(url: string, body: unknown) => api<T>(url, { method: "PATCH", body });
export const del = <T = unknown>(url: string) => api<T>(url, { method: "DELETE" });

/** Fetches data for a url (pass null to skip). */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<Meta | undefined>();
  const [loading, setLoading] = useState(url !== null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const my = ++seq.current;
    setLoading(true);
    try {
      const r = await api<T>(url);
      if (my !== seq.current) return;
      setData(r.data);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      if (my !== seq.current) return;
      setError((e as Error).message);
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, meta, loading, error, reload: load };
}

/** Server-driven list with search, filters and pagination. */
export function useList<T>(base: string, initialFilters: Record<string, string> = {}, limit = 10) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(initialFilters);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (debounced) params.set("search", debounced);
  Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
  const url = `${base}${base.includes("?") ? "&" : "?"}${params.toString()}`;
  const q = useApi<T[]>(url);

  return {
    rows: q.data ?? [],
    meta: q.meta,
    loading: q.loading,
    error: q.error,
    reload: q.reload,
    page,
    setPage,
    search,
    setSearch,
    filters,
    setFilter: (k: string, v: string) => {
      setFilters((f) => ({ ...f, [k]: v }));
      setPage(1);
    },
  };
}

export function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Minimal RFC4180-ish CSV parser (handles quoted fields). */
export function parseCSV(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      cur = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some((c) => c.trim())) rows.push(row);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().replace(/[\s_-]+/g, "").toLowerCase());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
