export function formatUsd(value: number, opts: { compact?: boolean } = {}): string {
  if (!Number.isFinite(value)) return "$0";
  const abs = Math.abs(value);
  if (opts.compact && abs >= 1000) {
    return `$${(value / 1000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  }
  if (abs >= 1000) return `$${Math.round(value).toLocaleString("en-US")}`;
  if (abs >= 100) return `$${value.toFixed(0)}`;
  return `$${value.toFixed(2)}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 10_000) return `${Math.round(value / 1000)}k`;
  return Math.round(value).toLocaleString("en-US");
}

export function formatPercent(share: number, digits = 0): string {
  return `${(share * 100).toFixed(digits)}%`;
}

export const SPEND_BANDS = [
  "Under $500 / month",
  "$500 – $2,000 / month",
  "$2,000 – $10,000 / month",
  "$10,000 – $50,000 / month",
  "Over $50,000 / month",
] as const;
