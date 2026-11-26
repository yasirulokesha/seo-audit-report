import * as cheerio from 'cheerio';
import { AuditCheck, CoreWebVitals, SeoReport } from '@/types/seo';

function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

async function checkFileExists(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SEOAuditBot/1.0)' },
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchPageSpeedVitals(targetUrl: string): Promise<CoreWebVitals> {
  const apiKey = process.env.PAGESPEED_API_KEY;
  const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  endpoint.searchParams.set('url', targetUrl);
  endpoint.searchParams.set('strategy', 'mobile');
  endpoint.searchParams.append('category', 'performance');
  endpoint.searchParams.append('category', 'seo');
  endpoint.searchParams.append('category', 'accessibility');
  endpoint.searchParams.append('category', 'best-practices');
  if (apiKey) {
    endpoint.searchParams.set('key', apiKey);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    const res = await fetch(endpoint.toString(), { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`PageSpeed API returned ${res.status}`);
    }

    const data = await res.json();
    const categories = data.lighthouseResult?.categories || {};
    const audits = data.lighthouseResult?.audits || {};

    return {
      performanceScore: categories.performance?.score != null ? Math.round(categories.performance.score * 100) : null,
      seoScore: categories.seo?.score != null ? Math.round(categories.seo.score * 100) : null,
      accessibilityScore: categories.accessibility?.score != null ? Math.round(categories.accessibility.score * 100) : null,
      bestPracticesScore: categories['best-practices']?.score != null ? Math.round(categories['best-practices'].score * 100) : null,
      lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
      cls: audits['cumulative-layout-shift']?.displayValue || 'N/A',
      tbt: audits['total-blocking-time']?.displayValue || 'N/A',
      fcp: audits['first-contentful-paint']?.displayValue || 'N/A',
      speedIndex: audits['speed-index']?.displayValue || 'N/A',
    };
  } catch {
    return {
      performanceScore: null,
      seoScore: null,
      accessibilityScore: null,
      bestPracticesScore: null,
      lcp: 'Unavailable',
      cls: 'Unavailable',
      tbt: 'Unavailable',
      fcp: 'Unavailable',
      speedIndex: 'Unavailable',
    };
  }
}

export async function analyzeWebsiteSeo(rawUrl: string): Promise<SeoReport> {
  const targetUrl = normalizeUrl(rawUrl);
  const parsedUrl = new URL(targetUrl);
  const origin = parsedUrl.origin;

  const startTime = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  // Run HTML fetch, robots.txt, sitemap.xml, and PageSpeed Insights concurrently
  const [htmlResponse, hasRobotsTxt, hasSitemapXml, vitals] = await Promise.all([
    fetch(targetUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    }),
    checkFileExists(`${origin}/robots.txt`),
    checkFileExists(`${origin}/sitemap.xml`),
    fetchPageSpeedVitals(targetUrl),
  ]);

  clearTimeout(timeout);
  const responseTimeMs = Date.now() - startTime;
  const html = await htmlResponse.text();
  const finalUrl = htmlResponse.url || targetUrl;
  const isHttps = finalUrl.startsWith('https://');

  const $ = cheerio.load(html);

  // Meta extraction
  const title = $('title').first().text().trim();
  const description = $('meta[name="description"]').attr('content')?.trim() || '';
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() || null;
  const robotsMeta = $('meta[name="robots"]').attr('content')?.trim() || null;
  const viewport = $('meta[name="viewport"]').attr('content')?.trim() || null;
  const lang = $('html').attr('lang')?.trim() || null;
  const ogTitle = $('meta[property="og:title"]').attr('content')?.trim() || null;
  const ogImage = $('meta[property="og:image"]').attr('content')?.trim() || null;

  // Headings
  const h1Elements = $('h1');
  const h1Texts = h1Elements.map((_, el) => $(el).text().trim()).get().filter(Boolean);
  const h2Count = $('h2').length;
  const h3Count = $('h3').length;

  // Images & Alt attributes
  const images = $('img');
  let imagesWithoutAlt = 0;
  images.each((_, img) => {
    const alt = $(img).attr('alt');
    if (alt === undefined || alt.trim() === '') {
      imagesWithoutAlt++;
    }
  });

  // Links
  let internalLinks = 0;
  let externalLinks = 0;
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const linkUrl = new URL(href, finalUrl);
      if (linkUrl.hostname === parsedUrl.hostname) {
        internalLinks++;
      } else {
        externalLinks++;
      }
    } catch {
      // Ignore malformed hrefs
    }
  });

  // Word count & Structured Data
  $('script, style, noscript').remove();
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText ? bodyText.split(' ').length : 0;

  // Re-load original HTML just to check JSON-LD scripts cleanly
  const hasSchemaOrg = html.includes('application/ld+json');

  // Build Deterministic Audit Checks
  const checks: AuditCheck[] = [];

  // 1. Title Tag
  if (!title) {
    checks.push({
      id: 'title',
      category: 'On-Page',
      label: 'Title Tag',
      status: 'fail',
      value: 'Missing',
      recommendation: 'Add a unique <title> tag between 50–60 characters containing your primary keyword.',
    });
  } else if (title.length < 30 || title.length > 65) {
    checks.push({
      id: 'title',
      category: 'On-Page',
      label: 'Title Tag Length',
      status: 'warn',
      value: `${title.length} characters`,
      recommendation: 'Adjust your title tag to stay between 50–60 characters so it does not truncate in Google SERPs.',
    });
  } else {
    checks.push({
      id: 'title',
      category: 'On-Page',
      label: 'Title Tag',
      status: 'pass',
      value: `${title.length} characters (Optimal)`,
      recommendation: 'Title length is well-optimized for search result display.',
    });
  }

  // 2. Meta Description
  if (!description) {
    checks.push({
      id: 'description',
      category: 'On-Page',
      label: 'Meta Description',
      status: 'fail',
      value: 'Missing',
      recommendation: 'Add a compelling meta description (120–160 characters) to improve click-through rates.',
    });
  } else if (description.length < 70 || description.length > 165) {
    checks.push({
      id: 'description',
      category: 'On-Page',
      label: 'Meta Description Length',
      status: 'warn',
      value: `${description.length} characters`,
      recommendation: 'Aim for 120–160 characters to prevent truncation on desktop and mobile.',
    });
  } else {
    checks.push({
      id: 'description',
      category: 'On-Page',
      label: 'Meta Description',
      status: 'pass',
      value: `${description.length} characters (Optimal)`,
      recommendation: 'Meta description length is within the ideal range.',
    });
  }

  // 3. H1 Heading
  if (h1Texts.length === 0) {
    checks.push({
      id: 'h1',
      category: 'On-Page',
      label: 'H1 Heading Tag',
      status: 'fail',
      value: '0 H1 tags found',
      recommendation: 'Include exactly one descriptive <h1> tag on the page to establish topic hierarchy.',
    });
  } else if (h1Texts.length > 1) {
    checks.push({
      id: 'h1',
      category: 'On-Page',
      label: 'H1 Heading Tag',
      status: 'warn',
      value: `${h1Texts.length} H1 tags found`,
      recommendation: 'Consolidate into a single primary <h1> tag and use <h2>–<h3> for subheadings.',
    });
  } else {
    checks.push({
      id: 'h1',
      category: 'On-Page',
      label: 'H1 Heading Tag',
      status: 'pass',
      value: '1 H1 tag found',
      recommendation: 'Single H1 heading properly defines the main page topic.',
    });
  }

  // 4. Image Alt Attributes
  if (images.length > 0 && imagesWithoutAlt > 0) {
    checks.push({
      id: 'img-alt',
      category: 'Content',
      label: 'Image Alt Attributes',
      status: imagesWithoutAlt > 3 ? 'fail' : 'warn',
      value: `${imagesWithoutAlt} of ${images.length} missing alt`,
      recommendation: 'Add descriptive alt text to all informational images for accessibility and Image Search SEO.',
    });
  } else {
    checks.push({
      id: 'img-alt',
      category: 'Content',
      label: 'Image Alt Attributes',
      status: 'pass',
      value: images.length === 0 ? 'No images found' : `All ${images.length} images have alt text`,
      recommendation: 'All images include descriptive alt attributes.',
    });
  }

  // 5. HTTPS Encryption
  checks.push({
    id: 'https',
    category: 'Technical',
    label: 'HTTPS Security',
    status: isHttps ? 'pass' : 'fail',
    value: isHttps ? 'Enabled (HTTPS)' : 'Insecure (HTTP)',
    recommendation: isHttps
      ? 'Site serves content securely over HTTPS.'
      : 'Install an SSL/TLS certificate and redirect all HTTP traffic to HTTPS.',
  });

  // 6. Canonical Tag
  checks.push({
    id: 'canonical',
    category: 'Technical',
    label: 'Canonical URL Tag',
    status: canonical ? 'pass' : 'warn',
    value: canonical || 'Missing',
    recommendation: canonical
      ? 'Canonical tag helps prevent duplicate content indexing.'
      : 'Add a self-referencing <link rel="canonical"> tag to prevent duplicate URL issues.',
  });

  // 7. Mobile Viewport
  checks.push({
    id: 'viewport',
    category: 'Technical',
    label: 'Mobile Viewport Meta',
    status: viewport ? 'pass' : 'fail',
    value: viewport ? 'Configured' : 'Missing',
    recommendation: viewport
      ? 'Viewport meta tag is present for mobile responsiveness.'
      : 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile-first indexing.',
  });

  // 8. Robots.txt & Sitemap.xml
  checks.push({
    id: 'robots',
    category: 'Technical',
    label: 'robots.txt File',
    status: hasRobotsTxt ? 'pass' : 'warn',
    value: hasRobotsTxt ? 'Found (/robots.txt)' : 'Not found',
    recommendation: hasRobotsTxt
      ? 'robots.txt is accessible to search engine crawlers.'
      : 'Create a /robots.txt file to guide crawler access and point to your sitemap.',
  });

  checks.push({
    id: 'sitemap',
    category: 'Technical',
    label: 'XML Sitemap',
    status: hasSitemapXml ? 'pass' : 'warn',
    value: hasSitemapXml ? 'Found (/sitemap.xml)' : 'Not found at default path',
    recommendation: hasSitemapXml
      ? 'XML sitemap is present for faster URL discovery.'
      : 'Generate an XML sitemap and submit it to Google Search Console.',
  });

  // 9. Structured Data (JSON-LD)
  checks.push({
    id: 'schema',
    category: 'Technical',
    label: 'Structured Data (Schema.org)',
    status: hasSchemaOrg ? 'pass' : 'warn',
    value: hasSchemaOrg ? 'JSON-LD Detected' : 'None detected',
    recommendation: hasSchemaOrg
      ? 'JSON-LD structured data enables rich snippets in search results.'
      : 'Add JSON-LD Schema markup (Organization, Article, Product, or FAQ) for rich SERP features.',
  });

  // 10. OpenGraph Social Tags
  checks.push({
    id: 'opengraph',
    category: 'Social',
    label: 'OpenGraph Social Tags',
    status: ogTitle && ogImage ? 'pass' : 'warn',
    value: ogTitle && ogImage ? 'Complete (og:title & og:image)' : 'Incomplete',
    recommendation:
      ogTitle && ogImage
        ? 'Social sharing previews are properly configured.'
        : 'Add og:title, og:description, and og:image meta tags for rich social link previews.',
  });

  // 11. Server Response Time (TTFB)
  checks.push({
    id: 'ttfb',
    category: 'Technical',
    label: 'HTML Server Response Time',
    status: responseTimeMs < 800 ? 'pass' : responseTimeMs < 1800 ? 'warn' : 'fail',
    value: `${responseTimeMs} ms`,
    recommendation:
      responseTimeMs < 800
        ? 'Fast initial server response time.'
        : 'Optimize server caching, CDN edge delivery, or database queries to reduce response latency.',
  });

  // Calculate Overall Weighted Score
  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const onPageRatio = ((passedCount + warnCount * 0.5) / checks.length) * 100;

  const overallScore =
    vitals.seoScore !== null && vitals.performanceScore !== null
      ? Math.round(onPageRatio * 0.5 + vitals.seoScore * 0.3 + vitals.performanceScore * 0.2)
      : Math.round(onPageRatio);

  return {
    url: targetUrl,
    finalUrl,
    timestamp: new Date().toISOString(),
    responseTimeMs,
    statusCode: htmlResponse.status,
    overallScore,
    meta: {
      title,
      titleLength: title.length,
      description,
      descriptionLength: description.length,
      canonical,
      robotsMeta,
      viewport,
      lang,
      ogTitle,
      ogImage,
    },
    headings: {
      h1Count: h1Texts.length,
      h1Texts,
      h2Count,
      h3Count,
    },
    assets: {
      totalImages: images.length,
      imagesWithoutAlt,
      internalLinks,
      externalLinks,
      wordCount,
    },
    technical: {
      isHttps,
      hasRobotsTxt,
      hasSitemapXml,
      hasSchemaOrg,
    },
    vitals,
    checks,
  };
}
