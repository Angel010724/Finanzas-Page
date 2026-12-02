"use client";

import dynamic from "next/dynamic";
import { useIsMobile } from "@/hooks/useIsMobile";
import type { SpendingChartDataPoint } from "./SpendingChartInner";

const SpendingChartInner = dynamic(() => import("./SpendingChartInner"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 240,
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
});

interface SpendingChartProps {
  data: SpendingChartDataPoint[];
}

export default function SpendingChart({ data }: SpendingChartProps) {
  const isMobile = useIsMobile();

  return (
    <div className="card" style={{ flex: 2, minWidth: 0 }}>
      <h3
        style={{
          fontSize: isMobile ? "0.9rem" : "1rem",
          fontWeight: 600,
          marginBottom: isMobile ? "0.75rem" : "1.25rem",
        }}
      >
        Gastos últimos 6 meses
      </h3>
      <SpendingChartInner data={data} isMobile={isMobile} />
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
