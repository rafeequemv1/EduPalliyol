import {createElement as el} from 'react';
import {renderToString} from 'react-dom/server';
import {describe, expect, it} from 'vitest';

import {postsPageOf, postsPath, type BlogHome, type BlogPost, type BlogPostSummary} from '../src/lib/data/blog-shape';
import {postJsonLd} from '../src/lib/seo';
import {RouteProvider} from '../src/theme/router.jsx';
import Blog from '../src/theme/screens/Blog.jsx';
import BlogPostScreen from '../src/theme/screens/BlogPost.jsx';

const summary = (over: Partial<BlogPostSummary> = {}): BlogPostSummary => ({
  slug: 'sleep-better',
  title: 'Sleep better',
  subtitle: 'Three habits that help',
  excerpt: 'Sleep is good.',
  publishedAt: '2026-11-20T09:00:00Z',
  updatedAt: '2026-11-21T09:00:00Z',
  featured: false,
  cover: null,
  authors: [{slug: 'ana', name: 'Ana Rivera', headline: 'Coach', avatar: null, bio: 'Ana coaches sleep.', websiteUrl: null, social: {x: 'https://x.com/ana'}}],
  categories: [{slug: 'sleep', name: 'Sleep', postsCount: 0}],
  readingMinutes: 4,
  ...over,
});

const route = (pathname: string, search = '') => ({pathname, search, hash: '', params: {}, navigate: null});
const draw = (pathname: string, screen: unknown, props: object, search = '') =>
  renderToString(el(RouteProvider, {value: route(pathname, search), children: el(screen as never, props as never)}));

describe('blog list addresses', () => {
  it('drops empty values, trims q and always names the page size', () => {
    expect(postsPath({})).toBe('/public/blog/posts?limit=12');
    expect(postsPath({category: 'sleep', q: '  naps ', page: 2})).toBe('/public/blog/posts?category=sleep&q=naps&page=2&limit=12');
    expect(postsPath({author: 'ana', featured: true, page: 1, limit: 100})).toBe('/public/blog/posts?author=ana&featured=true&limit=100');
  });
  it('pages by the platform total, and keeps only posts', () => {
    const page = postsPageOf([summary(), {} as BlogPostSummary], {total: 25}, {page: 2});
    expect(page).toMatchObject({page: 2, pages: 3, total: 25});
    expect(page.posts).toHaveLength(1);
    expect(postsPageOf(null, undefined, {}).posts).toEqual([]);
  });
});

describe('a post, rendered on the server', () => {
  const post: BlogPost = {
    ...summary(),
    body: {type: 'doc', content: [{type: 'paragraph', content: [{type: 'text', text: 'Rest is a skill.'}]}, {type: 'image', attrs: {src: 'javascript:alert(1)'}}]},
    seo: {title: 'Sleep better', description: 'Three habits', image: null, canonicalUrl: null},
    newsletter: {slug: 'weekly', name: 'Weekly', description: 'Every Friday.'},
    related: [summary({slug: 'naps', title: 'Naps'})],
  };
  it('has the body, every author with their bio and links, the sign-up form and related posts', () => {
    const html = draw('/blog/sleep-better', BlogPostScreen, {post});
    expect(html).toContain('Rest is a skill.');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="/blog/author/ana"');
    expect(html).toContain('Ana coaches sleep.');
    expect(html).toContain('https://x.com/ana');
    expect(html).toContain('Subscribe to Weekly');
    expect(html).toContain('href="/blog/naps"');
    expect(html).toContain('Nov 20, 2026');
  });
  it('without a newsletter, no sign-up form', () => {
    expect(draw('/blog/sleep-better', BlogPostScreen, {post: {...post, newsletter: null}})).not.toContain('Subscribe to');
  });
  it('its JSON-LD names every author and both dates', () => {
    const ld = postJsonLd(post, '/blog/sleep-better');
    expect(ld).toMatchObject({'@type': 'BlogPosting', headline: 'Sleep better', datePublished: post.publishedAt, dateModified: post.updatedAt});
    expect(ld.author).toEqual([expect.objectContaining({'@type': 'Person', name: 'Ana Rivera'})]);
  });
});

describe('the home, rendered on the server', () => {
  const home: BlogHome = {
    title: 'Notes',
    description: 'From the team',
    newsletter: {slug: 'weekly', name: 'Weekly', description: ''},
    categories: [{slug: 'sleep', name: 'Sleep', postsCount: 2}],
    authors: [{slug: 'ana', name: 'Ana Rivera', headline: 'Coach', bio: '', avatar: null, websiteUrl: null, social: {}, postsCount: 2}],
    postsCount: 2,
  };
  const posts = {posts: [summary({slug: 'first', title: 'First', featured: true}), summary({slug: 'second', title: 'Second'})], page: 1, pages: 1, total: 2};
  it('leads with the featured post, lists the rest, and shows the category tabs as small cards, with the AI for Science link', () => {
    const html = draw('/blog', Blog, {home, posts, query: {page: 1}});
    expect(html).toContain('Notes');
    expect(html.indexOf('href="/blog/first"')).toBeLessThan(html.indexOf('href="/blog/second"'));
    expect(html).toContain('Sleep');
    expect(html).toContain('All posts');
    expect(html).toContain('bh-lead');
    expect(html).toContain('href="/aiforscience"');
  });
  it('a filtered list has no lead post', () => {
    const html = draw('/blog', Blog, {home, posts, query: {category: 'sleep', page: 1}}, '?category=sleep');
    expect(html).not.toContain('bh-lead');
  });
});
