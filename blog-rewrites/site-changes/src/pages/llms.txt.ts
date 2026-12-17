import type {APIRoute} from 'astro';

import {school} from '@data/school.js';

import {fetchAllBlogPosts} from '../lib/data/blog';
import {fetchAllCourses} from '../lib/data/courses';
import {blogSeoOf} from '../theme/content/scidart-blog-seo';
import {toolSets} from '../theme/content/tool-collections';
import {canonicalUrl} from '../lib/seo';
import {fetchSeoFiles, fetchSiteSettings} from '../server/site-settings';

/**
 * `/llms.txt` (llmstxt.org: a short Markdown guide to the site for AI tools), RENDERED ON REQUEST, as
 * the school chose in Settings › General › SEO (`GET /api/v1/public/seo-files` → `llms`):
 *   - manual: the text it wrote (`llmsTxt`), cached for a minute;
 *   - auto:   built here from the school's name, the main pages and its listed courses;
 *   - off:    none (404).
 * An older platform without the setting: none, as before (404). The platform not answering: 503.
 */
export const prerender = false;

const PAGES: [string, string][] = [
  ['Courses', '/courses'],
  ['All products', '/all-products'],
  ['Library', '/library'],
  ['Membership', '/memberships'],
  ['About us', '/about-us'],
  ['Contact us', '/contact-us'],
  ['Blog', '/blog'],
  ['Free research tools', '/tools'],
];
/** At most this many courses (two catalogue pages). */
const MAX_PAGES = 2;

const text = (body: string, status = 200, cache = 'no-store', extra: Record<string, string> = {}) =>
  new Response(body, {status, headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': cache, ...extra}});
/** Markdown link text: no brackets or line breaks from the data. */
const clean = (value: string) => value.replace(/[[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

export const GET: APIRoute = async () => {
  const [{files, missing}, settings] = await Promise.all([fetchSeoFiles(), fetchSiteSettings()]);
  if (missing) return text('Not found\n', 404, 'public, max-age=3600');
  if (!files) return text('Not available right now\n', 503, 'no-store', {'Retry-After': '60'});
  if (files.llms === 'manual') {
    return files.llmsTxt.trim() ? text(files.llmsTxt.endsWith('\n') ? files.llmsTxt : `${files.llmsTxt}\n`, 200, 'public, max-age=60') : text('Not found\n', 404, 'public, max-age=60');
  }
  if (files.llms !== 'auto') return text('Not found\n', 404, 'public, max-age=60');

  const origin = settings?.seo.canonicalUrl;
  const url = (path: string) => canonicalUrl(path, origin) ?? path;
  const [courses, blog] = await Promise.all([fetchAllCourses({maxPages: MAX_PAGES}), fetchAllBlogPosts()]);
  const name = clean(settings?.name || school.name);
  const lines = [
    `# ${name}`,
    '',
    `> ${clean(school.tagline)} Free research tools, practical guides and courses for scientists, engineers and research students.`,
    '',
    `Every blog post is also served as Markdown: add \`.md\` to its address (for example ${url('/blog')}/<slug>.md). Please cite the post's own page.`,
    '',
    '## Pages',
    ...PAGES.map(([label, path]) => `- [${label}](${url(path)})`),
  ];
  if (blog.posts.length) {
    lines.push('', '## Guides and articles');
    for (const p of blog.posts) {
      const about = clean(blogSeoOf(p.slug)?.description || p.subtitle || p.excerpt || '');
      lines.push(`- [${clean(blogSeoOf(p.slug)?.title || p.title)}](${url(`/blog/${encodeURIComponent(p.slug)}`)})${about ? `: ${about}` : ''}`);
    }
  }
  for (const S of Object.values(toolSets)) {
    // A hub whose tools are still being built is a guide: list the hub itself, not tools that do not exist.
    if (!S.tools.length) {
      lines.push('', `## ${clean(S.name)}`, `- [${clean(S.title)}](${url(S.base)}): ${clean(S.lead)}`);
      continue;
    }
    lines.push('', `## Free ${S.name} tools`, ...S.tools.map(t => `- [${clean(t.name)}](${url(`${S.base}/${t.slug}`)}): ${clean(t.description)}`));
  }
  if (courses.ok && courses.entries.length) {
    lines.push('', '## Courses');
    for (const c of courses.entries) {
      const about = clean(c.shortDescription || '');
      lines.push(`- [${clean(c.title)}](${url(`/course/${encodeURIComponent(c.slug)}`)})${about ? `: ${about}` : ''}`);
    }
  }
  return text(`${lines.join('\n')}\n`, 200, courses.ok && blog.ok ? 'public, max-age=60' : 'no-store');
};
