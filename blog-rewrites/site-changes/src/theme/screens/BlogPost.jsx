import { useEffect, useMemo, useState } from 'react'
import RichDoc from '@/components/editor/RichDoc.jsx'
import { Icon } from '@/design-system'
import { postToc } from '@/lib/blog-toc.js'
import NotFound from '@/screens/NotFound.jsx'
import { AuthorCard, Byline, PostRow, ShareBar, SubscribeBox } from '@/components/blog/BlogParts.jsx'
import { categoryHref } from '@/lib/blog.js'
import { HUB_CARDS, HUB_TOP, MAIN_HUB, MAIN_HUB_POSTS, hubsForPost, topicHubForPost } from '@/content/hub-links'
import './blog.css'

// One post, Substack style: a single reading column with the category, a large title and subtitle,
// the byline (every author) and a share bar, the cover, the body in a reading face, the sign-up
// form of the post's newsletter, who wrote it, and more posts. SERVER-RENDERED from the platform
// (src/pages/blog/[slug].astro → GET /api/v1/public/blog/posts/{slug}): the body is the platform's
// rich text document, drawn by RichDoc on the server too, so search engines read it whole.

// The post's contents list (Scidart): its headings, sticky beside the text on a wide screen (the
// section being read is marked), a "Contents" button that opens it above the text on a narrow one.
function Contents({ items }) {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState(items[0]?.id)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const heads = items.map((i) => document.getElementById(i.id)).filter(Boolean)
    const seen = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (top) setCurrent(top.target.id)
    }, { rootMargin: '0px 0px -70% 0px' })
    heads.forEach((h) => seen.observe(h))
    return () => seen.disconnect()
  }, [items])
  return (
    <nav className={open ? 'bx-toc is-open' : 'bx-toc'} aria-label="Contents">
      <button type="button" className="bx-toc-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="menu" size={18} />Contents<Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
      </button>
      <p className="bx-toc-title">Contents</p>
      <ol className="bx-toc-list">
        {items.map((i) => (
          <li key={i.id} className={i.level > 1 ? 'is-sub' : undefined}>
            <a href={`#${i.id}`} className={current === i.id ? 'is-current' : undefined} aria-current={current === i.id ? 'location' : undefined} onClick={() => setOpen(false)}>{i.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// Scidart: a post that a free tool hub lists as one of its guides links back to that hub (hub and
// spoke, src/theme/content/hub-links.ts), so readers and search engines find the tools for the topic.
// Each card also links straight to the three tools a reader of the topic wants first, so the box
// ends on the tool itself rather than on another list to choose from.
function ToolCard({ card, top }) {
  return (
    <li>
      <a className="bx-tools-card" href={card.base}>
        <span className="bx-tools-name">{card.name}<Icon name="arrow-right" size={16} /></span>
        <span className="bx-tools-text">{card.text}</span>
      </a>
      {top?.length > 0 && (
        <ul className="bx-tools-top">
          {top.map((t) => (
            <li key={t.slug}><a href={`${card.base}/${t.slug}`}>{t.name}</a></li>
          ))}
        </ul>
      )}
    </li>
  )
}

function TopicTools({ slug }) {
  const hubs = hubsForPost(slug)
  const main = hubs.length === 0 && MAIN_HUB_POSTS.includes(slug)
  // A topic hub sits beside any tool hub: a post on AI for proteins belongs to both.
  const topic = topicHubForPost(slug)
  if (!hubs.length && !main && !topic) return null
  return (
    <section className="bx-tools" aria-labelledby="bx-tools-title">
      <h2 id="bx-tools-title" className="bx-label">Free tools for this topic</h2>
      <ul className="bx-tools-list">
        {main && <ToolCard card={MAIN_HUB} />}
        {hubs.map((k) => <ToolCard key={k} card={HUB_CARDS[k]} top={HUB_TOP[k]} />)}
        {topic && <ToolCard key={topic.base} card={topic} />}
      </ul>
    </section>
  )
}

export default function BlogPost({ post }) {
  const toc = useMemo(() => postToc(post?.body), [post?.body])
  if (!post) return <NotFound />
  const withToc = toc.items.length >= 2
  // With a contents list, the title, cover and text share the middle column, so the list on the
  // left starts level with the title (on a narrow screen it sits between the cover and the text).
  const col = withToc ? '' : 'bx-col '
  const head = (
    <header className={`${col}bx-post-head`}>
      <nav className="bx-crumb" aria-label="Breadcrumb">
        <a href="/blog">Blog</a>
        {post.categories?.map((c) => (
          <span key={c.slug}><span aria-hidden="true"> / </span><a href={categoryHref(c)}>{c.name}</a></span>
        ))}
      </nav>
      <h1 className="bx-post-title">{post.title}</h1>
      {post.subtitle && <p className="bx-post-sub">{post.subtitle}</p>}
      <Byline post={post} />
      <ShareBar post={post} />
    </header>
  )
  // The cover keeps its own shape (a wide diagram or a tall GIF is never cut).
  const cover = post.cover && (
    <figure className={`${col}bx-post-cover`}>
      <img src={post.cover.url} alt="" width="1600" height="900" decoding="async" fetchPriority="high" />
    </figure>
  )
  return (
    <div className="bx">
      <article className="bx-post">
        {withToc ? (
          <div className="bx-reading">
            <Contents items={toc.items} />
            <div className="bx-reading-main">
              {head}
              {cover}
              <RichDoc doc={toc.doc} className="bx-prose" />
            </div>
          </div>
        ) : (
          <>
            {head}
            {cover}
            <RichDoc doc={post.body} className="bx-col bx-prose" />
          </>
        )}

        <footer className="bx-col bx-post-foot">
          <TopicTools slug={post.slug} />
          <ShareBar post={post} />
          <SubscribeBox newsletter={post.newsletter} />
          {post.authors?.length > 0 && (
            <section className="bx-post-authors" aria-label="About the authors">
              <p className="bx-label">Written by</p>
              {post.authors.map((a) => <AuthorCard key={a.slug} author={a} />)}
            </section>
          )}
        </footer>
      </article>

      {post.related?.length > 0 && (
        <section className="bx-col bx-more" aria-labelledby="bx-more-title">
          <h2 id="bx-more-title" className="bx-section-title">Keep reading</h2>
          <div className="bx-rows">
            {post.related.map((p) => <PostRow key={p.slug} post={p} />)}
          </div>
        </section>
      )}
    </div>
  )
}
