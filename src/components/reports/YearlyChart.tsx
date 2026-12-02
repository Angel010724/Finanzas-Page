"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export interface YearlyChartProps {
  monthly: { month: string; income: number; expenses: number }[];
  isMobile: boolean;
}

export default function YearlyChart({ monthly, isMobile }: YearlyChartProps) {
  return (
    <div className="card" style={{ minWidth: 0 }}>
      <h3
        style={{
          fontSize: isMobile ? "0.9rem" : "1rem",
          fontWeight: 600,
          marginBottom: "0.75rem",
        }}
      >
        Ingresos vs gastos por mes
      </h3>
      <ResponsiveContainer width="100%" height={isMobile ? 200 : 280}>
        <BarChart data={monthly} barCategoryGap="20%" barGap={3}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border)"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            tick={{
              fontSize: isMobile ? 10 : 12,
              fill: "var(--text-secondary)",
            }}
            axisLine={false}
            tickLine={false}
          />
          {!isMobile && (
            <YAxis
              tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v >= 1000 ? `${v / 1000}k` : v}`}
            />
          )}
          <Tooltip
            contentStyle={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              fontSize: "0.8rem",
            }}
          />
          <Bar
            dataKey="income"
            fill="var(--accent)"
            radius={[4, 4, 0, 0]}
            name="Ingresos"
          />
          <Bar
            dataKey="expenses"
            fill="#2a2a4a"
            radius={[4, 4, 0, 0]}
            name="Gastos"
          />
        </BarChart>
      </ResponsiveContainer>
      <div style={{ display: "flex", gap: "1rem", marginTop: "0.75rem" }}>
        <span
          style={{
            fontSize: "0.75rem",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 2,
              background: "var(--accent)",
              display: "inline-block",
            }}
          />{" "}
          Ingresos
        </span>
        <span
          style={{
            fontSize: "0.75rem",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 2,
              background: "#2a2a4a",
              display: "inline-block",
            }}
          />{" "}
          Gastos
        </span>
      </div>
    </div>
  );
}
