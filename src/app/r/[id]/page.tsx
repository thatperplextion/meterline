import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReportView from "@/components/ReportView";
import { formatUsd } from "@/lib/format";
import { getStore, isValidReportId, type StoredReport } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function loadReport(id: string): Promise<StoredReport | null> {
  if (!isValidReportId(id)) return null;
  try {
    return await getStore().getReport(id);
  } catch (err) {
    console.error("Failed to load report", err);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) {
    return { title: "Report not found" };
  }
  const { result } = report.payload;
  const title = `${result.headline} · save ${formatUsd(result.totals.annualSavingsWithMeterline)}/yr`;
  const description = `${result.message} Prices checked ${result.priceCheckedOn}.`.slice(0, 300);
  const url = `/r/${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Meterline",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) notFound();
  return <ReportView report={report} />;
}
