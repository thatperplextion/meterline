import { ImageResponse } from "next/og";
import type { ReportResult } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import { getStore, isValidReportId } from "@/lib/store";

export const alt = "Meterline LLM savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ id: string }> };

export default async function Image({ params }: Props) {
  const { id } = await params;
  let result: ReportResult | null = null;
  if (isValidReportId(id)) {
    try {
      const report = await getStore().getReport(id);
      result = report?.payload.result ?? null;
    } catch {
      result = null;
    }
  }

  const annual = result ? formatUsd(result.totals.annualSavingsWithMeterline) : "$0";
  const monthly = result ? formatUsd(result.totals.monthlySavingsWithMeterline) : "$0";
  const current = result ? formatUsd(result.totals.currentMonthly) : "$0";
  const optimised = result ? formatUsd(result.totals.meterlineMonthly) : "$0";
  const lines = result ? result.lines.length : 0;
  const checked = result?.priceCheckedOn ?? "2026-12-21";
  const low = !result || result.tier === "low";
  const label = low ? "Estimated annual saving" : "Estimated annual savings";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #050912 0%, #0b1730 55%, #0a2a2c 100%)",
          color: "#e6ecf7",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 40, background: "#34e0c4", borderRadius: 10, padding: "0 9px 9px 9px" }}>
              <div style={{ width: 5, height: 12, background: "#050912", borderRadius: 2 }} />
              <div style={{ width: 5, height: 22, background: "#050912", borderRadius: 2 }} />
              <div style={{ width: 5, height: 9, background: "#050912", borderRadius: 2 }} />
              <div style={{ width: 5, height: 28, background: "#050912", borderRadius: 2 }} />
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>Meterline</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#8ea2c6" }}>LLM Savings Report</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: "#34e0c4", letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>
            {label}
          </div>
          <div style={{ display: "flex", fontSize: 148, fontWeight: 800, lineHeight: 1.05, letterSpacing: -4, color: low ? "#e6ecf7" : "#72f1dc" }}>
            {annual}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#b6c5e0", marginTop: 6 }}>
            {low
              ? "This stack is already close to the cheapest it can be."
              : `${monthly} a month across ${lines} workload ${lines === 1 ? "line" : "lines"}.`}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #1f2f4f", paddingTop: 22 }}>
          <div style={{ display: "flex", gap: 36, fontSize: 24, color: "#b6c5e0" }}>
            <div style={{ display: "flex" }}>
              Today: <span style={{ color: "#fff", fontWeight: 700, marginLeft: 8 }}>{current}/mo</span>
            </div>
            <div style={{ display: "flex" }}>
              With Meterline: <span style={{ color: "#fff", fontWeight: 700, marginLeft: 8 }}>{optimised}/mo</span>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#8ea2c6" }}>Prices checked {checked}</div>
        </div>
      </div>
    ),
    size,
  );
}
