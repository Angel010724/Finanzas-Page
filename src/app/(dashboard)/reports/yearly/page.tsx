"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useIsMobile } from "@/hooks/useIsMobile";

const YearlyChart = dynamic(
  () => import("@/components/reports/YearlyChart"),
  {
    ssr: false,
    loading: () => (
      <div
        className="card"
        style={{
          height: 280,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-secondary)",
          fontSize: "0.85rem",
        }}
      >
        Cargando gráfico...
      </div>
    ),
  }
);

interface YearlyData {
  monthly: { month: string; income: number; expenses: number }[];
  totalIncome: number;
  totalExpenses: number;
  avgMonthlyExpense: number;
  avgMonthlyIncome: number;
  bestMonth: { month: string; balance: number } | null;
  worstMonth: { month: string; balance: number } | null;
}

export default function YearlyReportPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<YearlyData | null>(null);
  const [loading, setLoading] = useState(true);
  const isMobile = useIsMobile();

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reports?type=yearly&year=${year}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: YearlyData | null) => {
        if (!cancelled) {
          if (json) setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  const fmt = (n: number) => `$${n.toLocaleString("es", { maximumFractionDigits: 0 })}`;

  if (loading) return <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "3rem 0" }}>Cargando reporte...</p>;

  const balance = (data?.totalIncome ?? 0) - (data?.totalExpenses ?? 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? "1rem" : "1.5rem" }}>
      {/* Year selector */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <button className="btn btn-ghost btn-sm" onClick={() => { setLoading(true); setYear(y => y - 1); }}>←</button>
        <span style={{ fontWeight: 700, fontSize: isMobile ? "1rem" : "1.25rem", minWidth: 60, textAlign: "center" }}>{year}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => { setLoading(true); setYear(y => y + 1); }}>→</button>
      </div>

      {/* Summary */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: isMobile ? "0.5rem" : "1rem" }}>
        <div className="card" style={{ padding: isMobile ? "0.75rem" : "1rem 1.25rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>Ingresos totales</p>
          <p style={{ fontWeight: 700, color: "var(--accent)", fontSize: isMobile ? "1rem" : "1.2rem" }}>{fmt(data?.totalIncome ?? 0)}</p>
        </div>
        <div className="card" style={{ padding: isMobile ? "0.75rem" : "1rem 1.25rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>Gastos totales</p>
          <p style={{ fontWeight: 700, color: "var(--danger)", fontSize: isMobile ? "1rem" : "1.2rem" }}>{fmt(data?.totalExpenses ?? 0)}</p>
        </div>
        <div className="card" style={{ padding: isMobile ? "0.75rem" : "1rem 1.25rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>Balance anual</p>
          <p style={{ fontWeight: 700, color: balance >= 0 ? "var(--accent)" : "var(--danger)", fontSize: isMobile ? "1rem" : "1.2rem" }}>{fmt(balance)}</p>
        </div>
        <div className="card" style={{ padding: isMobile ? "0.75rem" : "1rem 1.25rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>Prom. gasto/mes</p>
          <p style={{ fontWeight: 700, fontSize: isMobile ? "1rem" : "1.2rem" }}>{fmt(data?.avgMonthlyExpense ?? 0)}</p>
        </div>
      </div>

      {/* Bar chart */}
      <YearlyChart monthly={data?.monthly ?? []} isMobile={isMobile} />

      {/* Best / Worst Month */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? "0.75rem" : "1rem" }}>
        {data?.bestMonth && (
          <div className="card" style={{ padding: isMobile ? "1rem" : "1.25rem", borderLeft: "3px solid var(--accent)" }}>
            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>🏆 Mejor mes</p>
            <p style={{ fontWeight: 700, fontSize: "1.1rem" }}>{data.bestMonth.month}</p>
            <p style={{ color: "var(--accent)", fontWeight: 600, fontSize: "0.9rem" }}>+{fmt(data.bestMonth.balance)} balance</p>
          </div>
        )}
        {data?.worstMonth && (
          <div className="card" style={{ padding: isMobile ? "1rem" : "1.25rem", borderLeft: "3px solid var(--danger)" }}>
            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>📉 Peor mes</p>
            <p style={{ fontWeight: 700, fontSize: "1.1rem" }}>{data.worstMonth.month}</p>
            <p style={{ color: "var(--danger)", fontWeight: 600, fontSize: "0.9rem" }}>{fmt(data.worstMonth.balance)} balance</p>
          </div>
        )}
      </div>
    </div>
  );
}
