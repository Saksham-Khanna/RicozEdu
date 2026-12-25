import { useCallback, useEffect, useRef, useState } from "react";

export class ApiClientError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "";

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
  if (notesStatus401(res.status) && typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
  if (!res.ok || json.success === false) {
    throw new ApiClientError(res.status, json.error?.message ?? "Request failed", json.error?.fields);
  }
  return { data: json.data, meta: json.meta };
}

function notesStatus401(status) {
  return status === 401;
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
  return { page, setPage, search, setSearch, filters, setFilters, url };
}

export function downloadCSV(filename, rows) {
  if (!rows || !rows.length) return;
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCSV(file, cb) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return cb([]);
    const headers = lines[0].split(",").map((h) => h.replace(/^["']|["']$/g, "").trim());
    const data = lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.replace(/^["']|["']$/g, "").trim());
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = vals[idx] ?? "";
      });
      return obj;
    });
    cb(data);
  };
  reader.readAsText(file);
}
