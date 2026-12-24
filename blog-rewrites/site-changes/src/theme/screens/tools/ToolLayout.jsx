// The free tools' pages: a tool page (the tool, how to use it, questions, related tools), a niche's
// hub (Quantum ESPRESSO, ORCA…), each with that niche's course promoted on the right (if it has one), and the
// main /tools hub. `set` names the niche (src/theme/content/tool-collections.ts).
import { useMemo, useState } from 'react'
import { Breadcrumbs, Button, Icon, TextField } from '@/design-system'
import { Faq } from '@/components/lms/parts.jsx'
import { toolsHub } from '@/content/qe-tools'
import { toolSets, toolCollections } from '@/content/tool-collections'
import { HUB_GUIDES, HUB_OVERVIEW, HUB_RELATED, HUB_SKILLS, POSTS } from '@/content/hub-links'
import { skills, SKILL_KINDS, SKILLS_PATH } from '@/content/skills'
import { TOOL_CARDS, HUB_GLYPHS } from '@/content/tool-cards'
import ToolGlyph from '@/tools/shared/ToolGlyph.jsx'
import './tools.css'

const GROUP_ORDER = ['build', 'analyze', 'workflow']

export function CoursePromo({ set = 'qe' }) {
  const S = toolSets[set]
  const { course, advanced, community } = S.promo
  if (!course && !community) return null
  return (
    <aside className="qt-side" aria-label={'Learn ' + S.name}>
      {course && <div className="qt-promo">
        {course.cover && (
          <a className="qt-promo-cover" href={`/course/${course.slug}`} aria-label={course.title}>
            <img src={course.cover} alt="" width="640" height="360" loading="lazy" decoding="async" />
          </a>
        )}
        <div className="qt-promo-body">
          <p className="qt-promo-eyebrow">{course.eyebrow}</p>
          <h2 className="qt-promo-title"><a href={`/course/${course.slug}`}>{course.title}</a></h2>
          <p className="qt-promo-pitch">{course.pitch}</p>
          <ul className="qt-promo-points">
            {course.points.map((p) => <li key={p}><Icon name="check" size={16} />{p}</li>)}
          </ul>
          <Button href={`/course/${course.slug}`} variant="accent" block iconEnd="arrow-right">{course.cta}</Button>
          {advanced && (
            <a className="qt-promo-next" href={`/course/${advanced.slug}`}>
              <img src={advanced.cover} alt="" width="96" height="54" loading="lazy" decoding="async" />
              <span><small>{advanced.cta}</small>{advanced.title}</span>
            </a>
          )}
        </div>
      </div>}
      {community && <div className="qt-community">
        <Icon name="users" size={22} />
        <div>
          <h2 className="qt-community-title">{community.title}</h2>
          <p>{community.text}</p>
          <a className="qt-community-link" href={community.href} data-astro-reload>{community.cta}<Icon name="arrow-right" size={15} /></a>
        </div>
      </div>}
    </aside>
  )
}

// The topic hub's spokes (src/theme/content/hub-links.ts): the blog's guides on the topic, the Scidart
// Skills that teach it, an overview with questions (hubs with tools), and the hubs next to it.

/** The blog's guides on the hub's topic; `limit` on a tool page, where it is a short list. */
export function HubGuides({ set, limit, headingId = 'qt-reads' }) {
  const slugs = (HUB_GUIDES[set] || []).filter((s) => POSTS[s]).slice(0, limit || undefined)
  if (!slugs.length) return null
  const S = toolSets[set]
  return (
    <section className="qt-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="qt-h2">{S.name} guides on the blog</h2>
      <ul className="qt-softs">
        {slugs.map((slug) => (
          <li key={slug}>
            <a className="qt-soft" href={`/blog/${slug}`}>
              <span className="qt-soft-top"><span className="qt-soft-tag">Guide</span></span>
              <span className="qt-soft-name">{POSTS[slug].title}</span>
              {POSTS[slug].text && <span className="qt-soft-text">{POSTS[slug].text}</span>}
              <span className="qt-soft-foot">Read the guide<Icon name="arrow-right" size={15} /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const skillBySlug = Object.fromEntries(skills.map((k) => [k.slug, k]))

/**
 * The hands-on skills that teach the topic: live ones open, the rest say "Coming soon".
 * Since 24 Dec 2026 the ones that are not built yet point at the course catalogue, because the
 * `/skills` hub they used to point at was folded into it.
 */
function HubSkills({ set }) {
  const list = (HUB_SKILLS[set] || []).map((s) => skillBySlug[s]).filter(Boolean)
  if (!list.length) return null
  return (
    <section className="qt-section" aria-labelledby="qt-skills">
      <h2 id="qt-skills" className="qt-h2">Learn it hands-on</h2>
      <ul className="qt-softs">
        {list.map((k) => (
          <li key={k.slug}>
            <a className="qt-soft" href={k.href || SKILLS_PATH}>
              <span className="qt-soft-top">
                <span className="qt-soft-tag">{k.href ? SKILL_KINDS[k.kind].label : 'Coming soon'}</span>
              </span>
              <span className="qt-soft-name">{k.title}</span>
              <span className="qt-soft-text">{k.lead}</span>
              <span className="qt-soft-foot">{k.href ? SKILL_KINDS[k.kind].cta : 'See the courses'}<Icon name="arrow-right" size={15} /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What the program is and the questions people ask (hubs with tools; the guide hubs have theirs). */
function HubOverview({ set }) {
  const o = HUB_OVERVIEW[set]
  if (!o) return null
  return (
    <>
      <section className="qt-section qt-intro" aria-labelledby="qt-about">
        <h2 id="qt-about" className="qt-h2">{o.title}</h2>
        {o.intro.map((p) => <p key={p}>{p}</p>)}
      </section>
      <section className="qt-section" aria-labelledby="qt-faq">
        <h2 id="qt-faq" className="qt-h2">{toolSets[set].name} questions</h2>
        <Faq items={o.faq} />
      </section>
    </>
  )
}

/** The hubs next to this one. */
function RelatedHubs({ set }) {
  const list = (HUB_RELATED[set] || []).map((k) => toolSets[k]).filter(Boolean)
  if (!list.length) return null
  return (
    <section className="qt-section" aria-labelledby="qt-near">
      <h2 id="qt-near" className="qt-h2">Related free tool hubs</h2>
      <ul className="qt-niches">
        {list.map((h) => (
          <li key={h.key}>
            <a className="qt-niche" href={h.base}>
              <span className="qt-niche-icon"><Icon name={h.card.icon} size={22} /></span>
              <span className="qt-niche-name">{h.name}</span>
              <span className="qt-niche-text">{h.card.text}</span>
              <span className="qt-niche-foot">{h.tools.length ? `${h.tools.length} free tools` : 'Guide and tools'}<Icon name="arrow-right" size={16} /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A niche with no course or community to promote (Gaussian) uses the full width. */
const hasPromo = (S) => !!(S.promo.course || S.promo.community)

export function ToolCard({ tool, base, compact }) {
  return (
    <a className={'qt-card' + (compact ? ' is-compact' : '')} href={`${base}/${tool.slug}`}>
      <span className="qt-card-icon"><Icon name={tool.icon} size={20} /></span>
      <span className="qt-card-body">
        <span className="qt-card-name">{tool.name}</span>
        {!compact && <span className="qt-card-text">{tool.lead}</span>}
      </span>
    </a>
  )
}

export function ToolLayout({ set = 'qe', slug, children }) {
  const S = toolSets[set]
  const tool = S.bySlug[slug]
  return (
    <div className="qt">
      <header className="qt-hero">
        <div className="lms-wrap qt-hero-in">
          <Breadcrumbs items={[{ label: 'Tools', href: '/tools' }, { label: S.name, href: S.base }, { label: tool.name }]} />
          <h1 className="qt-title">{tool.name}</h1>
          <p className="qt-lead">{tool.lead}</p>
          <p className="qt-badges"><span><Icon name="shield" size={15} />Runs in your browser</span><span><Icon name="gift" size={15} />Free, no sign-up</span></p>
        </div>
      </header>
      <div className={'lms-wrap qt-grid' + (hasPromo(S) ? '' : ' is-solo')}>
        <div className="qt-main">
          <div className="qt-tool">{children}</div>
          <section className="qt-section" aria-labelledby="qt-how">
            <h2 id="qt-how" className="qt-h2">How to use it</h2>
            <ol className="qt-steps">{tool.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
          <section className="qt-section" aria-labelledby="qt-faq">
            <h2 id="qt-faq" className="qt-h2">Questions</h2>
            <Faq items={tool.faq} openFirst />
          </section>
          <section className="qt-section" aria-labelledby="qt-rel">
            <h2 id="qt-rel" className="qt-h2">Related tools</h2>
            <div className="qt-cards is-related">{tool.related.map((r) => S.bySlug[r] && <ToolCard key={r} tool={S.bySlug[r]} base={S.base} />)}</div>
            <p className="qt-more"><a className="lms-link" href={S.base}>All {S.name} tools<Icon name="arrow-right" size={15} /></a></p>
          </section>
          <HubGuides set={set} limit={3} />
        </div>
        <CoursePromo set={set} />
      </div>
    </div>
  )
}

/**
 * A hub whose tools are still being built (bioinformatics, molecular docking…): the guide that
 * stands in their place — where to start, the free software, what is coming, and the questions
 * beginners ask. `guide`: the niche's `guide` (src/theme/content/guide-hubs.ts).
 */
function HubGuide({ guide, name }) {
  const { intro, path, software, planned, faq } = guide
  return (
    <>
      <section className="qt-section qt-intro">
        {intro.map((p) => <p key={p}>{p}</p>)}
      </section>
      <section className="qt-section" aria-labelledby="qt-path">
        <h2 id="qt-path" className="qt-h2">Start here</h2>
        <ol className="qt-path">
          {path.map((s, i) => (
            <li key={s.title}>
              <span className="qt-path-n" aria-hidden="true">{i + 1}</span>
              <span className="qt-path-body">
                <strong>{s.title}</strong>
                <span>{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="qt-section" aria-labelledby="qt-soft">
        <h2 id="qt-soft" className="qt-h2">Free software you will need</h2>
        <ul className="qt-softs">
          {software.map((s) => (
            <li key={s.name}>
              <a className="qt-soft" href={s.url} target="_blank" rel="noopener noreferrer">
                <span className="qt-soft-top">
                  <span className="qt-soft-name">{s.name}</span>
                  <span className="qt-soft-tag">{s.tag}</span>
                </span>
                <span className="qt-soft-text">{s.text}</span>
                <span className="qt-soft-foot">Official site<Icon name="arrow-right" size={15} /></span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="qt-section" aria-labelledby="qt-soon">
        <h2 id="qt-soon" className="qt-h2">Tools we are building</h2>
        <p className="qt-soon-lead">
          These are not ready yet. Like our other free tools they will run entirely in your browser,
          with nothing to install and nothing sent to a server.
        </p>
        <ul className="qt-soons">
          {planned.map((t) => (
            <li key={t.name} className="qt-soon">
              <span className="qt-soon-icon"><Icon name="settings" size={18} /></span>
              <span className="qt-soon-body">
                <span className="qt-soon-name">{t.name}<span className="qt-soon-tag">Coming soon</span></span>
                <span className="qt-soon-text">{t.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="qt-section" aria-labelledby="qt-faq">
        <h2 id="qt-faq" className="qt-h2">{name} questions</h2>
        <Faq items={faq} openFirst />
      </section>
    </>
  )
}

/** `set` given: that niche's hub (/tools/quantumespresso, /tools/orca); none: the main /tools hub. */
export function ToolsHub({ set }) {
  return set && toolSets[set] ? <SetHub set={set} /> : <MainHub />
}

function SetHub({ set }) {
  const S = toolSets[set]
  return (
    <div className="qt">
      <header className="qt-hero">
        <div className="lms-wrap qt-hero-in">
          <Breadcrumbs items={[{ label: 'Tools', href: '/tools' }, { label: S.name }]} />
          <p className="qt-eyebrow">{toolsHub.eyebrow}</p>
          <h1 className="qt-title">{S.title}</h1>
          <p className="qt-lead">{S.lead}</p>
          <p className="qt-badges"><span><Icon name="shield" size={15} />{toolsHub.privacy}</span></p>
        </div>
      </header>
      <div className={'lms-wrap qt-grid' + (hasPromo(S) ? '' : ' is-solo')}>
        <div className="qt-main">
          {S.tools.length
            ? GROUP_ORDER.map((g) => (
                <section key={g} className="qt-section" aria-labelledby={'qt-g-' + g}>
                  <h2 id={'qt-g-' + g} className="qt-h2">{S.groups[g]}</h2>
                  <div className="qt-cards">{S.tools.filter((t) => t.group === g).map((t) => <ToolCard key={t.slug} tool={t} base={S.base} />)}</div>
                </section>
              ))
            : null}
          {S.tools.length > 0 && <HubOverview set={set} />}
          {S.guide && <HubGuide guide={S.guide} name={S.name} />}
          <HubGuides set={set} />
          <HubSkills set={set} />
          <RelatedHubs set={set} />
        </div>
        <CoursePromo set={set} />
      </div>
    </div>
  )
}

/**
 * /tools: a discovery page. The search sits at the top, the fields run down the left, and every
 * tool from every hub is a small card in the gallery. It is rendered on the server with nothing
 * filtered, so every tool is a real link for crawlers; the search and the field picker are client
 * state on top of that.
 */
const GALLERY = Object.values(toolSets).flatMap((s) =>
  s.tools.length
    ? s.tools.map((t) => {
        const card = TOOL_CARDS[`${s.key}/${t.slug}`]
        return {
          key: s.key,
          hub: s.name,
          href: `${s.base}/${t.slug}`,
          name: (card && card.name) || t.name,
          full: t.name,
          glyph: card ? card.glyph : 'molecule',
          text: card ? card.text : t.description,
          guide: false,
          hay: `${t.name} ${t.description} ${t.lead} ${t.slug} ${s.name} ${s.keywords}`.toLowerCase(),
        }
      })
    : [{
        key: s.key,
        hub: s.name,
        href: s.base,
        name: s.name,
        full: s.name,
        glyph: TOOL_CARDS[s.key] ? TOOL_CARDS[s.key].glyph : 'molecule',
        text: TOOL_CARDS[s.key] ? TOOL_CARDS[s.key].text : s.card.text,
        guide: true,
        hay: `${s.name} ${s.card.text} ${s.keywords} ${s.subCategory}`.toLowerCase(),
      }]
)

function MainHub() {
  const [q, setQ] = useState('')
  const [pick, setPick] = useState('all')
  const needle = q.trim().toLowerCase()
  const items = useMemo(() => {
    const words = needle ? needle.split(/\s+/) : []
    return GALLERY.filter(
      (it) => (pick === 'all' || it.key === pick) && words.every((w) => it.hay.includes(w))
    )
  }, [needle, pick])
  const picked = pick === 'all' ? null : toolSets[pick]

  return (
    <div className="qt qt-disc">
      <div className="qt-disc-bar">
        <div className="qt-disc-barin">
          <h1 className="qt-disc-title">{toolsHub.shortTitle}</h1>
          <TextField
            className="qt-disc-search"
            label={toolsHub.searchLabel}
            hideLabel
            iconStart="search"
            type="search"
            placeholder={toolsHub.searchPlaceholder}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <p className="qt-disc-count">{GALLERY.length} {toolsHub.countLabel}</p>
        </div>
      </div>

      <div className="qt-disc-grid">
        <aside className="qt-gal-side" aria-label={toolsHub.collectionsTitle}>
          <h2 className="qt-gal-sideh">{toolsHub.collectionsTitle}</h2>
          <ul className="qt-gal-nav">
            <li>
              <button
                type="button"
                className={'qt-gal-navbtn' + (pick === 'all' ? ' is-on' : '')}
                aria-pressed={pick === 'all'}
                onClick={() => setPick('all')}
              >
                <Icon name="grid" size={18} />
                <span className="qt-gal-navname">{toolsHub.allLabel}</span>
                <span className="qt-gal-navcount">{GALLERY.length}</span>
              </button>
            </li>
            {toolCollections.map((c) => (
              <li key={c.href} data-hub={c.key}>
                <button
                  type="button"
                  className={'qt-gal-navbtn' + (pick === c.key ? ' is-on' : '')}
                  aria-pressed={pick === c.key}
                  onClick={() => setPick(c.key)}
                >
                  <ToolGlyph name={HUB_GLYPHS[c.key]} size={18} />
                  <span className="qt-gal-navname">{c.name}</span>
                  <span className="qt-gal-navcount">{c.count || toolsHub.guideLabel}</span>
                </button>
                <a className="qt-gal-navopen" href={c.href} aria-label={`${toolsHub.openHubText}: ${c.name}`}>
                  <Icon name="arrow-right" size={15} />
                </a>
              </li>
            ))}
          </ul>
          <p className="qt-disc-lead">{toolsHub.lead}</p>
        </aside>

        <section className="qt-gal-main" aria-labelledby="qt-gal-h">
          <div className="qt-gal-bar">
            <h2 id="qt-gal-h" className="qt-gal-h">{picked ? picked.name : toolsHub.galleryTitle}</h2>
            <p className="qt-gal-meta" aria-live="polite">
              {items.length} of {GALLERY.length}
              {picked && (
                <> &middot; <a href={picked.base}>{toolsHub.openHubText}<Icon name="arrow-right" size={14} /></a></>
              )}
              {(needle || pick !== 'all') && (
                <> &middot; <button type="button" className="qt-gal-clear" onClick={() => { setQ(''); setPick('all') }}>{toolsHub.clearLabel}</button></>
              )}
            </p>
          </div>
          {items.length ? (
            <ul className="qt-gal-items">
              {items.map((it) => (
                <li key={it.href}>
                  <a className="qt-gal-item" href={it.href} data-hub={it.key} aria-label={`${it.full} \u2014 ${it.hub}`}>
                    <span className="qt-gal-ico"><ToolGlyph name={it.glyph} size={19} /></span>
                    <span className="qt-gal-item-name">{it.name}</span>
                    <span className="qt-gal-item-text">{it.text}</span>
                    <span className="qt-gal-item-hub">{it.guide ? toolsHub.guideLabel : it.hub}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="qt-gal-empty">{toolsHub.emptyText}</p>
          )}
        </section>
      </div>
    </div>
  )
}
