import type {APIRoute} from 'astro';

import {fetchBlogPaths} from '../lib/data/blog';
import {fetchAllCourses} from '../lib/data/courses';
import {fetchProductPage, fetchProductPaths, refused} from '../lib/data/product-pages';
import {canonicalUrl, xmlEscape as escape} from '../lib/seo';
import {readPageMeta} from '../platform/page-manifest.mjs';
import {fetchSeoFiles, fetchSiteSettings} from '../server/site-settings';

/**
 * `/sitemap.xml`, RENDERED ON REQUEST (cached for an hour): the public pages in `src/pages/` (found
 * automatically), the platform's listed courses, events, bundles, appointments and communities (read
 * straight from the platform, with no cookie) and every live blog post and its authors' pages (`fetchBlogPaths`). A new public dynamic route (`[slug].astro`) is not found automatically: add its URLs here,
 * as courses, products and posts are. Never listed: sign-in pages, the dashboard, the player,
 * checkout, the cart, search, errors, an A/B variant (`definePage({variantOf})`: the platform serves
 * it at the control's address), and a page that sells a product (`definePage({product})`) the
 * platform says isn't there (QA #1374): the product looked up on its own, as its page reads it
 * (`fetchProductPage`: one lookup per product, hidden and link-only products included; of its
 * `productType` when the page names one, else its checkout and every product page's read, any one
 * with data enough) and refused by every read (a 4xx but 408 and 429). The platform not answering
 * (the courses, or a product's read: a 5xx, 408, 429 or no answer at all) leaves those out, never
 * the rest, and that partial answer is not cached.
 *
 * A school that wrote its own sitemap (Settings › General › SEO › Sitemap: custom) gets it instead,
 * as it wrote it (`GET /api/v1/public/seo-files` → `sitemapXml`, which the platform checked: XML with
 * nothing a browser runs), cached for a minute and sandboxed. The site's own lists its pages on the
 * school's canonical origin (Settings › General › SEO), as the canonical tags and robots.txt do.
 */
export const prerender = false;

// `/blog/aiforscience` and `/aiskill` moved on 22 Dec 2026 and now only redirect: a sitemap lists
// the address a page is at, not the one it left.
// `/skills` and `/labs` folded into `/courses` on 24 Dec 2026 and now only redirect: a sitemap
// lists the address a page is at, not the one it left.
const EXCLUDE = new Set(['/blog/aiforscience', '/aiskill', '/skills', '/labs', '/404', '/500', '/search', '/login', '/signup', '/forgot-password', '/reset-password', '/verify-email', '/sign-in-link', '/verify', '/site-access', '/join-organization']);
const PRIVATE = /^\/(student|checkout|site-api|api)(\/|$)/;

/** A page file of `src/pages/` (as `import.meta.glob` keys it, `./lp/python.astro`) and what it sells. */
export interface PageEntry {
  path: string;
  product: string | null;
  productType: string | null;
  variant: boolean;
}

/** The public pages without a `[param]` (and not `_`-prefixed: Astro doesn't route those), with their `definePage`. */
export function pageEntries(sources: Record<string, string>): PageEntry[] {
  return Object.entries(sources)
    .filter(([file]) => !file.includes('[') && !/(^|\/)_/.test(file.slice(2)))
    .map(([file, source]) => {
      const path = `/${file.slice(2).replace(/\.astro$/, '').replace(/(^|\/)index$/, '')}`.replace(/\/+$/, '') || '/';
      const meta: {product?: string; productType?: string; variantOf?: string} = readPageMeta(source) ?? {};
      return {path, product: meta.product ?? null, productType: meta.productType ?? null, variant: Boolean(meta.variantOf)};
    })
    .filter(page => !PRIVATE.test(page.path) && !EXCLUDE.has(page.path));
}

/** The key a page's product is read under (`<type>:<slug>`; no type: `:<slug>`). */
export const productKey = (page: PageEntry) => `${page.productType ?? ''}:${page.product}`;

/**
 * The paths to list: no A/B variant, and a page that sells a product only when `sold` holds its
 * `productKey`. Pages without a product are always listed.
 */
export function listedPagePaths(pages: PageEntry[], sold: ReadonlySet<string>): string[] {
  return pages
    .filter(page => !page.variant)
    .filter(page => !page.product || sold.has(productKey(page)))
    .map(page => page.path)
    .sort();
}

/**
 * The pages' products that are there (`sold`, by `productKey`), each looked up once on its own
 * (`fetchProductPage`), and whether every lookup answered (`complete`): data or a refusal (any 4xx
 * but 408 and 429, `refused`) is an answer; a 5xx, 408, 429 or a read that throws isn't.
 */
export async function soldProducts(pages: PageEntry[]): Promise<{sold: Set<string>; complete: boolean}> {
  const wanted = new Map(pages.filter(page => page.product && !page.variant).map(page => [productKey(page), page] as const));
  const answers = await Promise.all([...wanted].map(async ([key, page]) => ({key, answer: await fetchProductPage(page.product!, page.productType)})));
  return {
    sold: new Set(answers.filter(({answer}) => answer.data).map(({key}) => key)),
    complete: answers.every(({answer}) => answer.data || refused(answer.status)),
  };
}

const pages = pageEntries(import.meta.glob<string>('./**/*.astro', {query: '?raw', import: 'default', eager: true}));

/** Nothing in a sitemap may run or load, whoever wrote it. */
const SANDBOX = "default-src 'none'; sandbox";

export const GET: APIRoute = async () => {
  const [{files}, settings] = await Promise.all([fetchSeoFiles(), fetchSiteSettings()]);
  if (files?.sitemapXml.trim()) {
    return new Response(files.sitemapXml, {
      headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'Content-Security-Policy': SANDBOX},
    });
  }
  const origin = settings?.seo.canonicalUrl;
  const [courses, products, posts, {sold, complete}] = await Promise.all([fetchAllCourses(), fetchProductPaths(), fetchBlogPaths(), soldProducts(pages)]);
  const paths = [
    ...listedPagePaths(pages, sold),
    ...(courses.ok ? courses.entries.map(c => `/course/${c.slug}`) : []),
    ...products,
    ...posts,
  ];
  const urls = [...new Set(paths)].flatMap(path => {
    const loc = canonicalUrl(path, origin);
    return loc ? [`  <url><loc>${escape(loc)}</loc></url>`] : [];
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}${urls.length ? '\n' : ''}</urlset>\n`;
  return new Response(body, {
    headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': courses.ok && complete ? 'public, max-age=3600' : 'no-store', 'Content-Security-Policy': SANDBOX},
  });
};
