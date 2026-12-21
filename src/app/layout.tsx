import type { Metadata, Viewport } from "next";
import "./globals.css";

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Meterline: LLM Cost Optimizer",
    template: "%s | Meterline",
  },
  description:
    "Describe your LLM workload and get an instant cost breakdown: cheaper models that still meet your quality bar, the pricing levers you are missing, and your monthly and annual savings.",
  applicationName: "Meterline",
  openGraph: {
    siteName: "Meterline",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#f1ece0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
