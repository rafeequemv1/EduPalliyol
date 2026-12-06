// WIRED — the platform's blog (Website › Blog in EzyCourse), read by SERVER code (the blog's
// pages and the sitemap) straight from the platform, with NO cookie (public, the same answer for
// everyone; the platform answers `Cache-Control: public, max-age=60` on the school's site):
//
//   GET /api/v1/public/blog                          the home: title, description, sign-up form, categories, authors
//   GET /api/v1/public/blog/posts?category=&author=&q=&featured=&page=&limit=   live posts, newest first
//   GET /api/v1/public/blog/posts/{postSlug}         one live post: body, authors, SEO, sign-up form, related
//   GET /api/v1/public/blog/authors/{authorSlug}     one author with live posts
//
// The browser reads the same lists itself (`blog-api.ts`) when a filter or a page changes. Shapes:
// docs/agent/site-api.md "Blog".
import {platformGet} from '../../platform/api';

import {type BlogAuthor, type BlogHome, type BlogPost, type BlogPostSummary, type BlogPostsQuery, postsPageOf, postsPath, withCover} from './blog-shape';

export * from './blog-shape';
/** The platform's largest page (the sitemap reads with it). */
const MAX_LIMIT = 100;
/** How many pages the sitemap reads at most (≤ 2,000 posts). */
const SITEMAP_MAX_PAGES = 20;

const SLUG = /^[a-z0-9-]{1,120}$/;

/** The blog's home (title, description, sign-up form, categories and authors with live posts). */
export function fetchBlogHome() {
  return platformGet<BlogHome>('/public/blog', {cookie: null});
}

/** A page of live posts. */
export async function fetchBlogPosts(query: BlogPostsQuery = {}) {
  const answer = await platformGet<BlogPostSummary[]>(postsPath(query), {cookie: null});
  return {...answer, page: answer.status === 200 ? postsPageOf(answer.data, answer.metadata, query) : null};
}

/** One live post: `status` 404 when there is none (a draft, a scheduled post, a wrong slug). */
export async function fetchBlogPost(slug: string) {
  if (!SLUG.test(slug)) return {status: 404, data: null, error: null};
  const answer = await platformGet<BlogPost>(`/public/blog/posts/${encodeURIComponent(slug)}`, {cookie: null});
  return answer.status === 200 && answer.data ? {...answer, data: withBrandedCovers(answer.data)} : answer;
}

/** The post, its related posts and its share image with the branded covers (`withCover`). */
function withBrandedCovers(post: BlogPost): BlogPost {
  const next = withCover(post);
  const related = Array.isArray(post.related) ? post.related.map(withCover) : post.related;
  // The share image is the cover unless the post has its own: follow the branded cover then too.
  const ownImage = post.seo?.image && post.seo.image.assetId !== post.cover?.assetId;
  const seo = post.seo && next.cover && !ownImage ? {...post.seo, image: next.cover} : post.seo;
  return {...next, related, seo};
}

/** One author with live posts: `status` 404 when there is none. */
export function fetchBlogAuthor(slug: string) {
  if (!SLUG.test(slug)) return Promise.resolve({status: 404, data: null, error: null});
  return platformGet<BlogAuthor>(`/public/blog/authors/${encodeURIComponent(slug)}`, {cookie: null});
}

/** Every live post's and author's page, for the sitemap; [] when the platform doesn't answer. */
export async function fetchBlogPaths(): Promise<string[]> {
  const paths: string[] = [];
  for (let page = 1; page <= SITEMAP_MAX_PAGES; page++) {
    const answer = await platformGet<BlogPostSummary[]>(postsPath({page, limit: MAX_LIMIT}), {cookie: null});
    if (answer.status !== 200 || !Array.isArray(answer.data)) break;
    for (const post of answer.data) {
      if (typeof post?.slug !== 'string') continue;
      paths.push(`/blog/${post.slug}`);
      for (const author of Array.isArray(post?.authors) ? post.authors : []) paths.push(`/blog/author/${author.slug}`);
    }
    if (answer.data.length < MAX_LIMIT) break;
  }
  return [...new Set(paths)];
}

/** Every live post's summary, newest first (llms.txt); `ok` false when the platform didn't answer. */
export async function fetchAllBlogPosts(maxPages = 5): Promise<{ok: boolean; posts: BlogPostSummary[]}> {
  const posts: BlogPostSummary[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const answer = await platformGet<BlogPostSummary[]>(postsPath({page, limit: MAX_LIMIT}), {cookie: null});
    if (answer.status !== 200 || !Array.isArray(answer.data)) return {ok: false, posts};
    posts.push(...answer.data.filter(p => typeof p?.slug === 'string' && typeof p?.title === 'string'));
    if (answer.data.length < MAX_LIMIT) break;
  }
  return {ok: true, posts};
}
