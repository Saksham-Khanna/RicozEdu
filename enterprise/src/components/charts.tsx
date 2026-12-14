"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const PALETTE = ["#771f3b", "#b04262", "#d4a373", "#71717a", "#a1a1aa", "#de9aaa", "#3f3f46", "#e4c3a0"];

const axis = { fontSize: 11, fill: "#a1a1aa" };
const tip = { borderRadius: 8, border: "1px solid #e4e4e7", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.06)" };

type Series = { key: string; label?: string; color?: string };

export function TrendChart({ data, series, kind = "area", height = 240, stacked = false, percent = false }: { data: Record<string, unknown>[]; series: Series[]; kind?: "area" | "bar" | "line"; height?: number; stacked?: boolean; percent?: boolean }) {
  const common = { data, margin: { top: 8, right: 8, left: -18, bottom: 0 } };
  const grid = <CartesianGrid stroke="#f4f4f5" vertical={false} />;
  const xs = <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" />;
  const ys = <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} domain={percent ? [0, 100] : undefined} />;
  const t = <Tooltip contentStyle={tip} cursor={{ fill: "#fafafa" }} />;
  const lg = series.length > 1 ? <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} /> : null;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {kind === "bar" ? (
          <BarChart {...common}>
            {grid}{xs}{ys}{t}{lg}
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label ?? s.key} stackId={stacked ? "a" : undefined} fill={s.color ?? PALETTE[i]} radius={stacked ? 0 : [4, 4, 0, 0]} maxBarSize={32} />
            ))}
          </BarChart>
        ) : kind === "line" ? (
          <LineChart {...common}>
            {grid}{xs}{ys}{t}{lg}
            {series.map((s, i) => (
              <Line key={s.key} type="monotone" dataKey={s.key} name={s.label ?? s.key} stroke={s.color ?? PALETTE[i]} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            ))}
          </LineChart>
        ) : (
          <AreaChart {...common}>
            {grid}{xs}{ys}{t}{lg}
            {series.map((s, i) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.label ?? s.key} stroke={s.color ?? PALETTE[i]} fill={s.color ?? PALETTE[i]} fillOpacity={0.1} strokeWidth={2} stackId={stacked ? "a" : undefined} />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function Donut({ data, height = 200 }: { data: { name: string; value: number }[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tip} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
