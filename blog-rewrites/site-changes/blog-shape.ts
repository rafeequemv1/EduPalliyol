// WIRED — the blog's shapes and list addresses (the platform's `/api/v1/public/blog…`), shared by the server reads (blog.ts) and the browser's
// (blog-api.ts): no server code here, so an island may import it. The platform's answers:
// docs/agent/site-api.md "Blog".

import {blogCovers} from '../../theme/content/scidart-blog-covers';

/** A gallery image the platform linked. */
export interface BlogImage {
  assetId: string;
  url: string;
}

/** An author on a post's byline, with what an "about the author" box shows. */
export interface BlogByline {
  slug: string;
  name: string;
  headline: string;
  avatar: BlogImage | null;
  bio: string;
  websiteUrl: string | null;
  social: Record<string, string>;
}

export interface BlogCategory {
  slug: string;
  name: string;
  postsCount: number;
}

/** The newsletter a sign-up form subscribes to (`POST /api/v1/newsletter-signups` with its slug). */
export interface BlogNewsletter {
  slug: string;
  name: string;
  description: string;
}

export interface BlogPostSummary {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  publishedAt: string;
  updatedAt: string;
  featured: boolean;
  cover: BlogImage | null;
  authors: BlogByline[];
  categories: BlogCategory[];
  readingMinutes: number;
}

export interface BlogPost extends BlogPostSummary {
  /** The rich text document (TipTap JSON): render it with `RichDoc`. */
  body: unknown;
  seo: {title: string; description: string; image: BlogImage | null; canonicalUrl: string | null};
  newsletter: BlogNewsletter | null;
  related: BlogPostSummary[];
}

export interface BlogAuthor {
  slug: string;
  name: string;
  headline: string;
  bio: string;
  avatar: BlogImage | null;
  websiteUrl: string | null;
  /** Network (x, linkedin, instagram, facebook, youtube, tiktok, github, threads, bluesky) → https URL. */
  social: Record<string, string>;
  postsCount: number;
}

export interface BlogHome {
  title: string;
  description: string;
  newsletter: BlogNewsletter | null;
  categories: BlogCategory[];
  authors: BlogAuthor[];
  postsCount: number;
}

export interface BlogPostsQuery {
  category?: string;
  author?: string;
  q?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface BlogPostsPage {
  posts: BlogPostSummary[];
  page: number;
  pages: number;
  total: number;
}

/** Posts on a list page. */
export const BLOG_PAGE_SIZE = 12;

/** `/public/blog/posts?…` with empty values dropped. */
export function postsPath({category, author, q, featured, page, limit = BLOG_PAGE_SIZE}: BlogPostsQuery = {}): `/${string}` {
  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (author) qs.set('author', author);
  if (q?.trim()) qs.set('q', q.trim().slice(0, 100));
  if (featured) qs.set('featured', 'true');
  if (page && page > 1) qs.set('page', String(page));
  qs.set('limit', String(limit));
  return `/public/blog/posts?${qs}`;
}

/** A page of posts as the screens read it. */
export function postsPageOf(data: BlogPostSummary[] | null, metadata: Record<string, unknown> | undefined, query: BlogPostsQuery): BlogPostsPage {
  const total = typeof metadata?.total === 'number' ? metadata.total : (data?.length ?? 0);
  const limit = query.limit ?? BLOG_PAGE_SIZE;
  const posts = Array.isArray(data) ? data.filter(p => p && typeof p.slug === 'string').map(withCover) : [];
  return {posts, page: query.page ?? 1, pages: Math.max(1, Math.ceil(total / limit)), total};
}

/** The post with its branded cover (`theme/content/scidart-blog-covers.ts`) in place of the platform's, if it has one. */
export function withCover<T extends {slug?: unknown; cover?: BlogImage | null}>(post: T): T {
  const cover = post && typeof post.slug === 'string' ? blogCovers[post.slug] : undefined;
  return cover ? {...post, cover} : post;
}
