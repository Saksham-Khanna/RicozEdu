import { useCallback, useEffect, useRef, useState } from "react";

export class ApiClientError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export async function api(url, opts = {}) {
  const isFormData = opts.body instanceof FormData;
  const fullUrl = url.startsWith("http") ? url : `${API_BASE}${url}`;
  let res;
  try {
    res = await fetch(fullUrl, {
      method: opts.method ?? "GET",
      headers: opts.body !== undefined && !isFormData ? { "Content-Type": "application/json" } : undefined,
      body: opts.body !== undefined ? (isFormData ? opts.body : JSON.stringify(opts.body)) : undefined,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiClientError(0, "Network error. Check your connection and try again.");
  }
  let json = {};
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
  return { data: json.data, meta: json.meta };
}

export const get = api;
export const post = (url, body = {}) => api(url, { method: "POST", body });
export const put = (url, body) => api(url, { method: "PUT", body });
export const patch = (url, body) => api(url, { method: "PATCH", body });
export const del = (url) => api(url, { method: "DELETE" });

export function useApi(url) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(undefined);
  const [loading, setLoading] = useState(url !== null);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const my = ++seq.current;
    setLoading(true);
    try {
      const r = await api(url);
      if (my !== seq.current) return;
      setData(r.data);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      if (my !== seq.current) return;
      setError(e.message);
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, meta, loading, error, reload: load };
}

export function useList(base, initialFilters = {}, limit = 10) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filters, setFilters] = useState(initialFilters);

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
  const q = useApi(url);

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
    setFilter: (k, v) => {
      setFilters((f) => ({ ...f, [k]: v }));
      setPage(1);
    },
  };
}

export function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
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

export function parseCSV(text) {
  const rows = [];
  let row = [];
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
