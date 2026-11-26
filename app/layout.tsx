import type { Metadata } from "next";
import "./global.css";

export const metadata: Metadata = {
  title: "SEO Performance & Technical Audit",
  description: "Analyze on-page SEO, technical health, and Google Lighthouse Core Web Vitals for any website.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
