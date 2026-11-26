export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface AuditCheck {
  id: string;
  category: 'On-Page' | 'Technical' | 'Social' | 'Content';
  label: string;
  status: CheckStatus;
  value: string;
  recommendation: string;
}

export interface CoreWebVitals {
  performanceScore: number | null;
  seoScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  lcp: string;
  cls: string;
  tbt: string;
  fcp: string;
  speedIndex: string;
}

export interface SeoReport {
  url: string;
  finalUrl: string;
  timestamp: string;
  responseTimeMs: number;
  statusCode: number;
  overallScore: number;
  meta: {
    title: string;
    titleLength: number;
    description: string;
    descriptionLength: number;
    canonical: string | null;
    robotsMeta: string | null;
    viewport: string | null;
    lang: string | null;
    ogTitle: string | null;
    ogImage: string | null;
  };
  headings: {
    h1Count: number;
    h1Texts: string[];
    h2Count: number;
    h3Count: number;
  };
  assets: {
    totalImages: number;
    imagesWithoutAlt: number;
    internalLinks: number;
    externalLinks: number;
    wordCount: number;
  };
  technical: {
    isHttps: boolean;
    hasRobotsTxt: boolean;
    hasSitemapXml: boolean;
    hasSchemaOrg: boolean;
  };
  vitals: CoreWebVitals;
  checks: AuditCheck[];
}
