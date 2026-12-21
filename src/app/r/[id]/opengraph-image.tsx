import { ImageResponse } from "next/og";
import type { ReportResult } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import { getStore, isValidReportId } from "@/lib/store";

export const alt = "Meterline LLM savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ id: string }> };

const TICKS = Array.from({ length: 58 });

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
          padding: "48px 64px 46px 64px",
          background: "#f1ece0",
          color: "#16130e",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        {/* Ruler ticks */}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 12 }}>
          {TICKS.map((_, i) => (
            <div
              key={i}
              style={{ width: 1, height: i % 8 === 0 ? 12 : 6, background: "rgba(22,19,14,0.35)" }}
            />
          ))}
        </div>

        {/* Masthead */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 3,
                height: 44,
                width: 44,
                background: "#ff5a1f",
                borderRadius: 3,
                padding: "0 7px 7px 7px",
              }}
            >
              <div style={{ width: 5, height: 10, background: "#16130e" }} />
              <div style={{ width: 5, height: 24, background: "#16130e" }} />
              <div style={{ width: 5, height: 6, background: "#16130e" }} />
              <div style={{ width: 5, height: 17, background: "#16130e" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.8 }}>Meterline</div>
              <div style={{ fontSize: 15, color: "#645d4e", letterSpacing: 3, textTransform: "uppercase" }}>
                LLM Cost Optimizer
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 17,
              color: "#645d4e",
              letterSpacing: 3,
              textTransform: "uppercase",
              border: "1px solid rgba(22,19,14,0.25)",
              padding: "8px 16px",
            }}
          >
            LLM Savings Statement
          </div>
        </div>

        {/* Figure */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 12, height: 12, background: "#ff5a1f" }} />
            <div style={{ fontSize: 22, color: "#b8390f", letterSpacing: 3, textTransform: "uppercase", fontWeight: 700 }}>
              {label}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 156,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: -6,
              color: low ? "#16130e" : "#124f39",
              marginTop: 6,
            }}
          >
            {annual}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
            <div style={{ width: 64, height: 4, background: "#ff5a1f" }} />
            <div style={{ fontSize: 27, color: "#645d4e" }}>
              {low
                ? "This stack is already close to the cheapest it can be."
                : `${monthly} a month across ${lines} workload ${lines === 1 ? "line" : "lines"}.`}
            </div>
          </div>
        </div>

        {/* Ledger footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(22,19,14,0.25)",
            paddingTop: 20,
          }}
        >
          <div style={{ display: "flex", gap: 40, fontSize: 22, color: "#645d4e" }}>
            <div style={{ display: "flex" }}>
              Today:{" "}
              <span style={{ color: "#16130e", fontWeight: 700, marginLeft: 8 }}>{current}/mo</span>
            </div>
            <div style={{ display: "flex" }}>
              With Meterline:{" "}
              <span style={{ color: "#124f39", fontWeight: 700, marginLeft: 8 }}>{optimised}/mo</span>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 17, color: "#645d4e", letterSpacing: 2, textTransform: "uppercase" }}>
            Prices checked {checked}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
