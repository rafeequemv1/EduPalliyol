// The free tools' pages: a tool page (the tool, how to use it, questions, related tools), a niche's
// hub (Quantum ESPRESSO, ORCA…), each with that niche's course promoted on the right (if it has one), and the
// main /tools hub. `set` names the niche (src/theme/content/tool-collections.ts).
import { Breadcrumbs, Button, Icon } from '@/design-system'
import { Faq } from '@/components/lms/parts.jsx'
import { toolsHub } from '@/content/qe-tools'
import { toolSets, toolCollections } from '@/content/tool-collections'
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
            : S.guide && <HubGuide guide={S.guide} name={S.name} />}
        </div>
        <CoursePromo set={set} />
      </div>
    </div>
  )
}

/** /tools: a short header and one minimal card per niche. No promotion: each niche's own page has it. */
function MainHub() {
  return (
    <div className="qt">
      <header className="qt-hero">
        <div className="lms-wrap qt-hero-in">
          <p className="qt-eyebrow">{toolsHub.eyebrow}</p>
          <h1 className="qt-title">{toolsHub.title}</h1>
          <p className="qt-lead">{toolsHub.lead}</p>
        </div>
      </header>
      <section className="lms-wrap qt-hub" aria-labelledby="qt-fields">
        <h2 id="qt-fields" className="qt-h2">{toolsHub.collectionsTitle}</h2>
        <ul className="qt-niches">
          {toolCollections.map((c) => (
            <li key={c.href}>
              <a className="qt-niche" href={c.href}>
                <span className="qt-niche-icon"><Icon name={c.icon} size={22} /></span>
                <span className="qt-niche-name">{c.name}</span>
                <span className="qt-niche-text">{c.text}</span>
                <span className="qt-niche-foot">{c.foot}<Icon name="arrow-right" size={16} /></span>
              </a>
            </li>
          ))}
        </ul>
        <p className="qt-hub-note"><Icon name="shield" size={15} />{toolsHub.privacy}</p>
      </section>
    </div>
  )
}
