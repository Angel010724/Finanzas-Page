"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { CATEGORIES } from "@/types";

export interface MonthlyChartsProps {
  daily: { day: string; income: number; expenses: number }[];
  categories: { category: string; amount: number; percentage: number }[];
  isMobile: boolean;
}

const getCat = (id: string) =>
  CATEGORIES.find((c) => c.id === id) ?? {
    label: id,
    icon: "📦",
    color: "#6b7280",
  };

const PIE_COLORS = CATEGORIES.map((c) => c.color);

export default function MonthlyCharts({
  daily,
  categories,
  isMobile,
}: MonthlyChartsProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        gap: "1rem",
      }}
    >
      {/* Line chart */}
      <div className="card" style={{ flex: 2, minWidth: 0 }}>
        <h3
          style={{
            fontSize: isMobile ? "0.9rem" : "1rem",
            fontWeight: 600,
            marginBottom: "0.75rem",
          }}
        >
          Tendencia diaria
        </h3>
        <ResponsiveContainer width="100%" height={isMobile ? 180 : 240}>
          <LineChart data={daily}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={{
                fontSize: isMobile ? 9 : 11,
                fill: "var(--text-secondary)",
              }}
              axisLine={false}
              tickLine={false}
              interval={isMobile ? 4 : 2}
            />
            {!isMobile && (
              <YAxis
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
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
            <Line
              type="monotone"
              dataKey="income"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={false}
              name="Ingresos"
            />
            <Line
              type="monotone"
              dataKey="expenses"
              stroke="var(--danger)"
              strokeWidth={2}
              dot={false}
              name="Gastos"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Pie chart */}
      <div className="card" style={{ flex: 1, minWidth: 0 }}>
        <h3
          style={{
            fontSize: isMobile ? "0.9rem" : "1rem",
            fontWeight: 600,
            marginBottom: "0.75rem",
          }}
        >
          Por categoría
        </h3>
        {categories.length === 0 ? (
          <p
            style={{
              color: "var(--text-secondary)",
              fontSize: "0.85rem",
              textAlign: "center",
              padding: "2rem 0",
            }}
          >
            Sin datos
          </p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={isMobile ? 160 : 180}>
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={isMobile ? 35 : 45}
                  outerRadius={isMobile ? 60 : 70}
                  paddingAngle={2}
                >
                  {categories.map((c, i) => (
                    <Cell
                      key={c.category}
                      fill={
                        getCat(c.category).color ||
                        PIE_COLORS[i % PIE_COLORS.length]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    fontSize: "0.8rem",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.5rem",
                marginTop: "0.5rem",
              }}
            >
              {categories.slice(0, 5).map((c) => (
                <span
                  key={c.category}
                  style={{
                    fontSize: "0.7rem",
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.25rem",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 2,
                      background: getCat(c.category).color,
                      display: "inline-block",
                    }}
                  />
                  {getCat(c.category).label} {c.percentage}%
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
