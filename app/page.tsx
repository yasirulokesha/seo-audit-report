'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Globe,
  Gauge,
  FileText,
  Image as ImageIcon,
  Link2,
  ShieldCheck,
  Printer,
  Download,
  Loader2,
  ExternalLink,
  ArrowLeft,
} from 'lucide-react';
import { CheckStatus, SeoReport } from '@/types/seo';

const HERO_MOUNTAIN_IMAGE =
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2000&q=85';

function ScoreBadge({
  score,
  label,
  featured = false,
}: {
  score: number | null;
  label: string;
  featured?: boolean;
}) {
  const displayScore = score ?? 0;

  if (featured) {
    return (
      <div className="flex flex-col justify-between rounded-2xl bg-[#0B0D10] p-5 text-white shadow-[0_14px_34px_-14px_rgba(15,23,42,0.35)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-white/50 uppercase">
            {label}
          </span>
          <span className="h-2 w-2 rounded-full bg-[#16A8F8]" />
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-4xl font-bold tracking-tight text-white">
            {score !== null ? score : '—'}
          </span>
          {score !== null && <span className="text-xs text-white/45">/ 100</span>}
        </div>
      </div>
    );
  }

  const badgeStyle =
    score === null
      ? 'text-slate-400 bg-slate-100'
      : displayScore >= 85
      ? 'text-emerald-700 bg-emerald-50 border border-emerald-200/80'
      : displayScore >= 60
      ? 'text-amber-700 bg-amber-50 border border-amber-200/80'
      : 'text-rose-700 bg-rose-50 border border-rose-200/80';

  const scoreColor =
    score === null
      ? 'text-slate-400'
      : displayScore >= 85
      ? 'text-[#111315]'
      : displayScore >= 60
      ? 'text-amber-600'
      : 'text-rose-600';

  const statusLabel =
    score === null
      ? 'Pending'
      : displayScore >= 85
      ? 'Optimal'
      : displayScore >= 60
      ? 'Needs Work'
      : 'Critical';

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          {label}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}>
          {statusLabel}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className={`text-3xl font-bold tracking-tight ${scoreColor}`}>
          {score !== null ? score : '—'}
        </span>
        {score !== null && <span className="text-xs text-slate-400">/100</span>}
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === 'pass') return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />;
  if (status === 'warn') return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />;
  return <XCircle className="h-5 w-5 shrink-0 text-rose-600" />;
}

function SeoAuditContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlParam = searchParams.get('url');

  const [url, setUrl] = useState(urlParam || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SeoReport | null>(null);
  const [filter, setFilter] = useState<'all' | CheckStatus>('all');

  const runAudit = useCallback(async (targetUrl: string) => {
    if (!targetUrl.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Audit failed');
      }
      setReport(data);
      setFilter('all');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (urlParam) {
      setUrl(urlParam);
      runAudit(urlParam);
    }
  }, [urlParam, runAudit]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set('url', url.trim());
    router.push(`?${params.toString()}`, { scroll: false });

    runAudit(url);
  }

  function handleDownloadJson() {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `cloudend-seo-report-${new URL(report.finalUrl).hostname}.json`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
  }

  const filteredChecks = report
    ? report.checks.filter((check) => (filter === 'all' ? true : check.status === filter))
    : [];

  return (
    <div className="min-h-screen bg-white text-[#111315] antialiased selection:bg-[#16A8F8]/20 selection:text-[#0B0D0F]">
      {/* CloudEnd Rounded Alpine Hero Container */}
      <div className="mx-auto max-w-[1360px] px-3 pt-3 sm:px-5 sm:pt-5 print:p-0">
        <div className="relative overflow-hidden rounded-[28px] bg-[#6FA6D6] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.22)] print:rounded-none print:bg-white print:shadow-none">
          <img
            src={HERO_MOUNTAIN_IMAGE}
            alt="Sunlit alpine landscape"
            className="absolute inset-0 h-full w-full object-cover object-center print:hidden"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#4B89C8]/70 via-[#4E8BC7]/45 to-black/60 print:hidden"
          />

          {/* Floating White Pill Navigation Bar */}
          <header className="relative z-20 mx-auto max-w-5xl px-4 pt-5 sm:px-6 print:hidden">
            <div className="flex items-center justify-between rounded-2xl bg-white/95 px-4 py-2.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18)] backdrop-blur-md sm:px-5">
              <a
                href="https://cloudendsolutions.com"
                className="flex items-center gap-2.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16A8F8] text-white shadow-xs">
                  <Gauge className="h-4 w-4" />
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-[#111315]">
                    Cloudend
                  </span>
                  <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-block">
                    SEO Analyzer
                  </span>
                </div>
              </a>

              <div className="flex items-center gap-2.5">
                <a
                  href="https://cloudendsolutions.com"
                  className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white sm:inline-flex"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Main Website</span>
                </a>
                <a
                  href="https://cloudendsolutions.com/#contact"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#272B30]"
                >
                  <span>Book a call</span>
                </a>
              </div>
            </div>
          </header>

          {/* Centered Hero Search Section */}
          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 pt-12 pb-14 text-center sm:pt-16 sm:pb-16 print:py-6 print:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md print:hidden">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16A8F8]" />
              <span>Technical &amp; On-Page SEO Architecture Audit</span>
            </div>

            <h1 className="mt-4 text-3xl leading-[1.1] font-semibold tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.22)] sm:text-5xl print:text-2xl print:text-[#111315] print:drop-shadow-none">
              Website SEO Performance Audit
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.25)] sm:text-base print:text-slate-600 print:drop-shadow-none">
              Inspect on-page metadata, heading structure, crawlability, and live Google Lighthouse Core Web Vitals.
            </p>

            {/* White Frosted Inline Analysis Box */}
            <div className="mt-7 w-full max-w-xl rounded-2xl bg-white/95 p-3 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.3)] backdrop-blur-md print:hidden">
              <form onSubmit={handleFormSubmit} className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="https://yourcompany.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={loading}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-4 text-xs text-[#111315] outline-none placeholder:text-slate-400 focus:border-[#16A8F8] focus:bg-white disabled:opacity-60 sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A8F8] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0D96E3] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span>Analyze →</span>
                    </>
                  )}
                </button>
              </form>

              <p className="mt-2 text-[11px] text-slate-500">
                {loading
                  ? 'Crawling HTML tags, checking robots.txt/sitemap, and running Google PageSpeed Lighthouse (8–15s)...'
                  : 'Powered by CloudEnd Solutions · Free instant technical SEO diagnostics'}
              </p>
            </div>

            {error && (
              <div className="mt-4 w-full max-w-xl rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-left text-xs text-rose-800 shadow-md backdrop-blur-md sm:text-sm">
                <strong>Audit Error:</strong> {error}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Report Results */}
      {report && (
        <main className="mx-auto max-w-6xl space-y-8 px-6 py-10 sm:py-12">
          {/* Report Meta & Actions Bar */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-slate-50/70 p-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3 py-0.5 text-[11px] font-semibold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  HTTP {report.statusCode}
                </span>
                <span className="text-xs text-slate-500">
                  Audited on {new Date(report.timestamp).toLocaleString()}
                </span>
              </div>
              <a
                href={report.finalUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-lg font-semibold tracking-tight text-[#111315] transition-colors hover:text-[#16A8F8]"
              >
                {report.finalUrl}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2.5 print:hidden">
              <button
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#111315] shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#272B30]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {/* Score Overview Grid */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <ScoreBadge score={report.overallScore} label="Overall SEO Health" featured />
            <ScoreBadge score={report.vitals.seoScore} label="Lighthouse SEO" />
            <ScoreBadge score={report.vitals.performanceScore} label="Mobile Speed" />
            <ScoreBadge score={report.vitals.accessibilityScore} label="Accessibility" />
            <ScoreBadge score={report.vitals.bestPracticesScore} label="Best Practices" />
          </section>

          {/* Google SERP Preview & Core Web Vitals */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Google SERP Preview */}
            <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#16A8F8] uppercase">
                    Search Appearance
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-[#111315]">
                    Google SERP Snippet Preview
                  </h2>
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="truncate text-xs text-slate-500">{report.finalUrl}</div>
                <div className="mt-1 line-clamp-1 text-lg font-medium text-[#1a0dab]">
                  {report.meta.title || 'Untitled Page (Missing <title> tag)'}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {report.meta.description ||
                    'No meta description found. Google will automatically generate a snippet from visible page text.'}
                </p>
              </div>
            </section>

            {/* Core Web Vitals */}
            <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#16A8F8] uppercase">
                  PageSpeed Insights
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#111315]">
                  Mobile Core Web Vitals
                </h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">LCP (Paint)</div>
                  <div className="mt-1 text-lg font-bold text-[#111315]">{report.vitals.lcp}</div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">CLS (Shift)</div>
                  <div className="mt-1 text-lg font-bold text-[#111315]">{report.vitals.cls}</div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">TBT (Blocking)</div>
                  <div className="mt-1 text-lg font-bold text-[#111315]">{report.vitals.tbt}</div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">Server TTFB</div>
                  <div className="mt-1 text-lg font-bold text-[#111315]">
                    {report.responseTimeMs} ms
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Content & Structure Summary */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText className="h-4 w-4 text-[#16A8F8]" />
                Word Count
              </div>
              <div className="mt-2 text-2xl font-bold text-[#111315]">
                {report.assets.wordCount.toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-[#16A8F8]" />
                Headings (H1 / H2 / H3)
              </div>
              <div className="mt-2 text-2xl font-bold text-[#111315]">
                {report.headings.h1Count} / {report.headings.h2Count} / {report.headings.h3Count}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ImageIcon className="h-4 w-4 text-[#16A8F8]" />
                Images (Missing Alt)
              </div>
              <div className="mt-2 text-2xl font-bold text-[#111315]">
                {report.assets.totalImages}{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({report.assets.imagesWithoutAlt} missing)
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Link2 className="h-4 w-4 text-[#16A8F8]" />
                Links (Int / Ext)
              </div>
              <div className="mt-2 text-2xl font-bold text-[#111315]">
                {report.assets.internalLinks} / {report.assets.externalLinks}
              </div>
            </div>
          </section>

          {/* Detailed Audit Checklist */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#16A8F8] uppercase">
                  Diagnostics
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#111315]">
                  Detailed Audit Checklist
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-full border border-slate-200 bg-slate-50 p-1 print:hidden">
                {(['all', 'fail', 'warn', 'pass'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                      filter === tab
                        ? 'bg-[#111315] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-[#111315]'
                    }`}
                  >
                    {tab === 'all'
                      ? `All (${report.checks.length})`
                      : `${tab} (${report.checks.filter((c) => c.status === tab).length})`}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredChecks.map((check) => (
                <div key={check.id} className="flex items-start gap-4 py-4">
                  <div className="mt-0.5">
                    <StatusIcon status={check.status} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#111315]">
                          {check.label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {check.category}
                        </span>
                      </div>
                      <span className="rounded-md bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                        {check.value}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {check.recommendation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CloudEnd Conversion Banner */}
          <section className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#16A8F8] p-7 text-white shadow-[0_20px_50px_-15px_rgba(22,168,248,0.4)] sm:flex-row sm:items-center sm:p-8 print:hidden">
            <div className="max-w-xl">
              <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Want CloudEnd Solutions to fix these SEO &amp; speed issues?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/90 sm:text-sm">
                Our engineering team optimizes Core Web Vitals, structured metadata, and technical search architecture for high-growth businesses.
              </p>
            </div>
            <a
              href="https://cloudendsolutions.com/#contact"
              className="shrink-0 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#111315] shadow-xs transition-transform hover:scale-[1.02]"
            >
              Book Free Consultation →
            </a>
          </section>
        </main>
      )}
    </div>
  );
}

export default function SeoAuditDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate-500">
          Loading Cloudend SEO Analyzer...
        </div>
      }
    >
      <SeoAuditContent />
    </Suspense>
  );
}
