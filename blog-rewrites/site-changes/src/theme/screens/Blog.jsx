import { useEffect, useMemo, useState } from 'react'
import { Button, EmptyState, Notice, SearchField, Skeleton } from '@/design-system'
import { useSearchParams } from '@/router.jsx'
import { useLoad } from '@/lib/use-site-json.js'
import { listPosts } from '@data/blog-api'
import './blog.css'

// The blog's home: a quiet, academic journal page. A serif masthead, then a left list of categories
// (with search, and AI for Science, which links to /aiforscience), the lead post as one row, then small cards
// (three to a row on a wide screen) with Load more. SERVER-RENDERED (src/pages/blog/index.astro reads
// `home` and the first page of `posts` from the platform); a tab or a search reads only the posts, in
// the browser (`listPosts`), and keeps them in the address (?category=&q=); Load more adds the next page.
//
// Props: home (GET /api/v1/public/blog), posts (a BlogPostsPage), query (the page's own ?…).

const SETTLE_MS = 300
// A page is the lead and twelve cards (three rows of four).
export const BLOG_HOME_PAGE_SIZE = 13

const same = (a, b) => (a.category || '') === (b.category || '') && (a.q || '') === (b.q || '') && (a.page || 1) === (b.page || 1)
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dayOf = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? DAY.format(new Date(t)) : '' }
const href = (post) => `/blog/${post.slug}`

function Cover({ post, className, eager = false }) {
  return post.cover?.url
    ? <img className={className} src={post.cover.url} alt="" loading={eager ? 'eager' : 'lazy'} width="640" height="400" />
    : <span className={`${className} bh-blank`} aria-hidden="true" />
}

function Meta({ post }) {
  const cat = post.categories?.[0]?.name
  const parts = [dayOf(post.publishedAt), post.readingMinutes > 0 ? `${post.readingMinutes} min read` : ''].filter(Boolean)
  return (
    <p className="bh-meta">
      {cat && <span className="bh-cat">{cat}</span>}
      {parts.map((p) => <span key={p}>{p}</span>)}
    </p>
  )
}

/** The lead post: one row, picture and text side by side. */
function Lead({ post }) {
  const by = post.authors?.[0]
  return (
    <article className="bh-lead">
      <a className="bh-lead-media" href={href(post)} tabIndex={-1} aria-hidden="true"><Cover post={post} className="bh-lead-img" eager /></a>
      <div className="bh-lead-body">
        <Meta post={post} />
        <h2 className="bh-lead-title"><a href={href(post)}>{post.title}</a></h2>
        {(post.excerpt || post.subtitle) && <p className="bh-lead-text">{post.excerpt || post.subtitle}</p>}
        {by && <p className="bh-by">By <a href={`/blog/author/${by.slug}`}>{by.name}</a></p>}
      </div>
    </article>
  )
}

/** A small card: picture, meta, a two-line serif title. */
function Card({ post }) {
  return (
    <article className="bh-card">
      <a className="bh-card-media" href={href(post)} tabIndex={-1} aria-hidden="true"><Cover post={post} className="bh-card-img" /></a>
      <Meta post={post} />
      <h3 className="bh-card-title"><a href={href(post)}>{post.title}</a></h3>
    </article>
  )
}

function GridSkeletons() {
  return (
    <div className="bh-grid" aria-busy="true" aria-label="Loading posts">
      {[0, 1, 2, 3].map((i) => <div key={i} className="bh-card"><Skeleton height={140} /><Skeleton width="40%" height={12} /><Skeleton width="90%" height={18} /></div>)}
    </div>
  )
}

export default function Blog({ home, posts: initial, query: initialQuery = {} }) {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const [typed, setTyped] = useState(params.get('q') || '')
  const [q, setQ] = useState(typed.trim())
  // Load more: the pages after the first, read in the browser and added under it.
  const [more, setMore] = useState({ key: '', posts: [], page: 1, pages: 1, busy: false, error: null })

  // Typing waits for a pause before it asks.
  useEffect(() => {
    const t = setTimeout(() => setQ(typed.trim()), typed.trim() ? SETTLE_MS : 0)
    return () => clearTimeout(t)
  }, [typed])

  const query = { category: category || undefined, q: q || undefined, page: 1, limit: BLOG_HOME_PAGE_SIZE }
  const key = JSON.stringify(query)
  const fromServer = initial && same(query, { ...initialQuery, page: initialQuery.page || 1 })
  const loaded = useLoad(fromServer ? null : key, (signal) => listPosts(query, { signal }))
  const data = fromServer ? initial : loaded.data
  const busy = !fromServer && (loaded.loading || q !== typed.trim())

  const go = (next, { replace = false } = {}) => {
    const out = new URLSearchParams()
    const merged = { category, q, ...next }
    if (merged.category) out.set('category', merged.category)
    if (merged.q) out.set('q', merged.q)
    setParams(out, { replace })
  }
  useEffect(() => {
    if ((params.get('q') || '') !== q) go({ q }, { replace: true })
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const extra = more.key === key ? more : { posts: [], page: data?.page || 1, pages: data?.pages || 1, busy: false, error: null }
  const loadMore = async () => {
    const page = extra.page + 1
    setMore({ ...extra, key, busy: true, error: null })
    try {
      const next = await listPosts({ ...query, page })
      setMore({ key, posts: [...extra.posts, ...next.posts], page: next.page, pages: next.pages, busy: false, error: null })
    } catch (error) {
      setMore({ ...extra, key, busy: false, error })
    }
  }

  const filtering = Boolean(category || q)
  const list = useMemo(() => [...(data?.posts || []), ...extra.posts], [data, extra.posts])
  // The plain home opens with the lead post; a tab or a search shows every post as a card.
  const lead = !filtering && list.length > 0 ? list.find((p) => p.featured) || list[0] : null
  const rest = list.filter((p) => p !== lead)
  const title = home?.title || 'Blog'
  const description = home?.description || 'Notes, guides and ideas for researchers: scientific illustration, research skills, science communication and AI for science.'
  const categories = home?.categories || []

  return (
    <div className="bh">
      <div className="bh-wrap">
        <header className="bh-head">
          <p className="bh-kicker">Scidart · Journal</p>
          <h1 className="bh-title">{title}</h1>
          <p className="bh-lede">{description}</p>
        </header>

        <div className="bh-layout">
        <aside className="bh-aside">
          <SearchField className="bh-search" size="sm" label="Search posts" hideLabel placeholder="Search posts" value={typed} onChange={(e) => setTyped(e.target.value)} onClear={() => setTyped('')} />
          <nav className="bh-cats" aria-labelledby="bh-cats-title">
            <h2 id="bh-cats-title" className="bh-label">Categories</h2>
            <ul>
              <li><button type="button" className="bh-catbtn" aria-pressed={!category} onClick={() => go({ category: '' })}>All posts</button></li>
              <li>
                <a className="bh-catbtn bh-catlink" href="/aiforscience">AI for Science <span className="bh-new">New</span></a>
              </li>
              {categories.filter((c) => c.slug !== 'ai-for-science').map((c) => (
                <li key={c.slug}>
                  <button type="button" className="bh-catbtn" aria-pressed={category === c.slug} onClick={() => go({ category: c.slug })}>
                    <span>{c.name}</span>{c.postsCount > 0 && <span className="bh-count">{c.postsCount}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="bh-main">
        {loaded.error && !data ? (
          <Notice tone="danger" title="We couldn’t load the posts" action={<Button variant="secondary" size="sm" onClick={loaded.retry}>Try again</Button>}>
            Something went wrong on our side. Try again in a moment.
          </Notice>
        ) : (
          <>
            <p className="bh-sr" role="status">{busy ? 'Loading posts' : `${data?.total ?? 0} ${data?.total === 1 ? 'post' : 'posts'}`}</p>
            {lead && (
              <section className="bh-section" aria-label="Latest post">
                <Lead post={lead} />
              </section>
            )}

            <section className="bh-section" aria-labelledby="bh-all-title">
              {(rest.length > 0 || filtering) && <h2 id="bh-all-title" className="bh-label">{filtering ? 'Posts' : 'More posts'}</h2>}
              {busy && !data ? <GridSkeletons /> : rest.length === 0 && !lead ? (
                <EmptyState
                  icon="file"
                  title={filtering ? 'No posts found' : 'No posts yet'}
                  action={filtering ? <Button variant="secondary" onClick={() => { setTyped(''); go({ category: '', q: '' }) }}>Clear filters</Button> : null}
                >
                  {filtering ? 'Try another word or category.' : 'New posts show here as soon as they are published.'}
                </EmptyState>
              ) : (
                <div className={'bh-grid' + (busy ? ' is-busy' : '')}>{rest.map((post) => <Card key={post.slug} post={post} />)}</div>
              )}
              {extra.error && <Notice tone="danger" title="We couldn’t load more posts">Try again in a moment.</Notice>}
              {extra.page < extra.pages && (
                <div className="bh-more"><button type="button" className="bh-more-btn" onClick={loadMore} disabled={extra.busy} aria-busy={extra.busy || undefined}>{extra.busy ? 'Loading…' : 'Load more posts'}</button></div>
              )}
            </section>
          </>
        )}
        </div>
        </div>
      </div>
    </div>
  )
}
