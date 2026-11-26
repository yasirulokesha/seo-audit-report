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
} from 'lucide-react';
import { CheckStatus, SeoReport } from '@/types/seo';

function ScoreBadge({ score, label }: { score: number | null; label: string }) {
  const displayScore = score ?? 0;
  const colorClass =
    score === null
      ? 'text-slate-400 border-slate-200 bg-slate-50'
      : displayScore >= 85
      ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
      : displayScore >= 60
      ? 'text-amber-700 border-amber-200 bg-amber-50'
      : 'text-rose-700 border-rose-200 bg-rose-50';

  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border p-4 ${colorClass}`}>
      <span className="text-3xl font-bold tracking-tight">
        {score !== null ? score : '—'}
      </span>
      <span className="mt-1 text-xs font-medium uppercase tracking-wider opacity-80">
        {label}
      </span>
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

  // Automatically trigger audit when ?url=... is present in the URL
  useEffect(() => {
    if (urlParam) {
      setUrl(urlParam);
      runAudit(urlParam);
    }
  }, [urlParam, runAudit]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    // Sync the browser URL parameter so the report link is shareable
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
    link.download = `seo-report-${new URL(report.finalUrl).hostname}.json`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
  }

  const filteredChecks = report
    ? report.checks.filter((check) => (filter === 'all' ? true : check.status === filter))
    : [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Hero / Search Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex items-center gap-2 text-indigo-600 font-semibold text-sm mb-2">
            <Gauge className="h-4 w-4" />
            <span>Technical & On-Page SEO Analyzer</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Website SEO Performance Audit
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Enter any public URL to inspect on-page metadata, heading structure, crawlability, and live Google Lighthouse Core Web Vitals.
          </p>

          <form onSubmit={handleFormSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-11 pr-4 text-base shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Analyzing Site...</span>
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" />
                  <span>Generate Report</span>
                </>
              )}
            </button>
          </form>

          {loading && (
            <p className="mt-3 text-sm text-slate-500">
              Crawling HTML tags, checking robots.txt/sitemap, and running Google PageSpeed Lighthouse (typically takes 8–15 seconds)...
            </p>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <strong>Audit Error:</strong> {error}
            </div>
          )}
        </div>
      </header>

      {/* Report Results */}
      {report && (
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
          {/* Report Meta & Actions */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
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
                className="mt-1 inline-flex items-center gap-1.5 text-lg font-semibold text-slate-900 hover:text-indigo-600"
              >
                {report.finalUrl}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {/* Score Overview Grid */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <ScoreBadge score={report.overallScore} label="Overall SEO Health" />
            <ScoreBadge score={report.vitals.seoScore} label="Lighthouse SEO" />
            <ScoreBadge score={report.vitals.performanceScore} label="Mobile Speed" />
            <ScoreBadge score={report.vitals.accessibilityScore} label="Accessibility" />
            <ScoreBadge score={report.vitals.bestPracticesScore} label="Best Practices" />
          </section>

          {/* Google SERP Preview & Core Web Vitals */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Google SERP Preview */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Google Search Snippet Preview</h2>
              <p className="text-xs text-slate-500 mb-4">How this page appears in organic search results</p>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="text-xs text-slate-600 truncate">{report.finalUrl}</div>
                <div className="mt-1 text-lg font-medium text-[#1a0dab] line-clamp-1">
                  {report.meta.title || 'Untitled Page (Missing <title> tag)'}
                </div>
                <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                  {report.meta.description ||
                    'No meta description found. Google will automatically generate a snippet from visible page text.'}
                </p>
              </div>
            </section>

            {/* Core Web Vitals */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Mobile Core Web Vitals</h2>
              <p className="text-xs text-slate-500 mb-4">Measured via Google PageSpeed Insights</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">LCP (Paint)</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">{report.vitals.lcp}</div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">CLS (Shift)</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">{report.vitals.cls}</div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">TBT (Blocking)</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">{report.vitals.tbt}</div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Server TTFB</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">{report.responseTimeMs} ms</div>
                </div>
              </div>
            </section>
          </div>

          {/* Content & Structure Summary */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText className="h-4 w-4 text-indigo-500" />
                Word Count
              </div>
              <div className="mt-2 text-2xl font-bold">{report.assets.wordCount.toLocaleString()}</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-indigo-500" />
                Headings (H1 / H2 / H3)
              </div>
              <div className="mt-2 text-2xl font-bold">
                {report.headings.h1Count} / {report.headings.h2Count} / {report.headings.h3Count}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ImageIcon className="h-4 w-4 text-indigo-500" />
                Images (Missing Alt)
              </div>
              <div className="mt-2 text-2xl font-bold">
                {report.assets.totalImages}{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({report.assets.imagesWithoutAlt} missing)
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Link2 className="h-4 w-4 text-indigo-500" />
                Links (Int / Ext)
              </div>
              <div className="mt-2 text-2xl font-bold">
                {report.assets.internalLinks} / {report.assets.externalLinks}
              </div>
            </div>
          </section>

          {/* Detailed Audit Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Detailed Audit Checklist</h2>
                <p className="text-sm text-slate-500">Actionable technical and on-page recommendations</p>
              </div>

              <div className="flex flex-wrap gap-2 print:hidden">
                {(['all', 'fail', 'warn', 'pass'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      filter === tab
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                        <span className="font-semibold text-slate-900">{check.label}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {check.category}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-700">
                        {check.value}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{check.recommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default function SeoAuditDashboard() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 p-10 text-slate-500">Loading analyzer...</div>}>
      <SeoAuditContent />
    </Suspense>
  );
}
