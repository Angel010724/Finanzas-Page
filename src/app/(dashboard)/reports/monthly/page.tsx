"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Download, Printer } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

const MonthlyCharts = dynamic(
  () => import("@/components/reports/MonthlyCharts"),
  {
    ssr: false,
    loading: () => (
      <div
        className="card"
        style={{
          height: 240,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-secondary)",
          fontSize: "0.85rem",
        }}
      >
        Cargando gráficos...
      </div>
    ),
  }
);

const MONTH_NAMES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

interface MonthlyData {
  daily: { day: string; income: number; expenses: number }[];
  categories: { category: string; amount: number; percentage: number }[];
  totalIncome: number;
  totalExpenses: number;
  prevIncome: number;
  prevExpenses: number;
  transactionCount: number;
}

export default function MonthlyReportPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<MonthlyData | null>(null);
  const [loading, setLoading] = useState(true);
  const isMobile = useIsMobile();

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reports?type=monthly&month=${month}&year=${year}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: MonthlyData | null) => {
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
  }, [month, year]);

  const diff = (curr: number, prev: number) => {
    if (prev === 0) return null;
    return Math.round(((curr - prev) / prev) * 100);
  };

  if (loading) return <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "3rem 0" }}>Cargando reporte...</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? "1rem" : "1.5rem" }}>
      {/* Month selector + Export */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            setLoading(true);
            if (month === 1) { setMonth(12); setYear(y => y - 1); } else setMonth(m => m - 1);
          }}>←</button>
          <span style={{ fontWeight: 600, fontSize: isMobile ? "0.9rem" : "1rem", minWidth: isMobile ? 110 : 140, textAlign: "center" }}>
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            setLoading(true);
            if (month === 12) { setMonth(1); setYear(y => y + 1); } else setMonth(m => m + 1);
          }}>→</button>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-secondary btn-sm" onClick={() => window.open(`/api/export?type=csv&month=${month}&year=${year}`, "_blank")}>
            <Download size={14} /> {isMobile ? "CSV" : "Exportar CSV"}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> {isMobile ? "PDF" : "Imprimir"}
          </button>
        </div>
      </div>

      {/* Comparison cards */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: isMobile ? "0.5rem" : "1rem" }}>
        {[
          { label: "Ingresos", val: data?.totalIncome ?? 0, prev: data?.prevIncome ?? 0, color: "var(--accent)" },
          { label: "Gastos", val: data?.totalExpenses ?? 0, prev: data?.prevExpenses ?? 0, color: "var(--danger)" },
          { label: "Balance", val: (data?.totalIncome ?? 0) - (data?.totalExpenses ?? 0), prev: (data?.prevIncome ?? 0) - (data?.prevExpenses ?? 0), color: "#3b82f6" },
          { label: "Transacciones", val: data?.transactionCount ?? 0, prev: 0, color: "var(--text-primary)" },
        ].map(c => {
          const d = c.prev > 0 ? diff(c.val, c.prev) : null;
          return (
            <div key={c.label} className="card" style={{ padding: isMobile ? "0.75rem" : "1rem 1.25rem" }}>
              <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>{c.label}</p>
              <p style={{ fontWeight: 700, color: c.color, fontSize: isMobile ? "1rem" : "1.2rem" }}>
                {c.label === "Transacciones" ? c.val : `$${c.val.toLocaleString("es", { maximumFractionDigits: 0 })}`}
              </p>
              {d !== null && (
                <p style={{ fontSize: "0.7rem", color: d >= 0 ? (c.label === "Gastos" ? "var(--danger)" : "var(--accent)") : (c.label === "Gastos" ? "var(--accent)" : "var(--danger)"), fontWeight: 500 }}>
                  {d >= 0 ? "+" : ""}{d}% vs mes anterior
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <MonthlyCharts
        daily={data?.daily ?? []}
        categories={data?.categories ?? []}
        isMobile={isMobile}
      />
    </div>
  );
}
