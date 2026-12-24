// The powder XRD course (/labs/powder-xrd): seven chapters of short lessons (chapters.jsx), each
// Learn → Try it → Check, with toon-shaded 3D demos. Progress, answers and scans stay in this
// browser (localStorage); nothing is sent anywhere. Chapter 1 is free; the Scidart Skills membership
// opens the rest (the owner, 2026-12-13).
import { useEffect, useRef, useState } from 'react'
import { Breadcrumbs, Button, Drawer, Icon, ProgressBar, Skeleton } from '@/design-system'
import { useStoredState } from './hooks'
import { CHAPTERS, LESSONS, OLD_STEPS, lessonById } from './chapters'
import { GLOSSARY } from './content'
import '../../styles/page-hero.css'
import SkillsPlan from '@/screens/skills/SkillsPlan.jsx'
import { useSkillsAccess } from '@/screens/skills/use-skills-access.js'
import { useSkillProgressSync } from '../../../lib/data/skills-progress.js'
import '../../screens/skills/skills-plan.css'
import './xrd.css'
import './course.css'

const STORE = 'scidart.course.powder-xrd.v2'
const OLD_STORE = 'scidart.lab.powder-xrd.v1'
const INITIAL = { lesson: LESSONS[0].id, done: [], answers: {}, scans: {}, ground: {}, mount: {}, ids: {}, counts: {}, migrated: false }
const KIND = { learn: { label: 'Learn', icon: 'book' }, do: { label: 'Try it', icon: 'target' }, check: { label: 'Check', icon: 'quiz' } }
const TOTAL_MIN = CHAPTERS.reduce((s, c) => s + c.minutes, 0)

export default function XrdCourse({ offer = null, monthly = null, yearly = null }) {
  const [p, setP, ready] = useStoredState(STORE, INITIAL)
  const [glossary, setGlossary] = useState(false)
  const [menu, setMenu] = useState(false)
  const heading = useRef(null)
  const lesson = lessonById(p.lesson) || LESSONS[0]
  const at = LESSONS.indexOf(lesson)
  const chapter = lesson.chapter
  const access = useSkillsAccess()
  // On the staging address every chapter opens, so the school can review the whole course before it goes live.
  const [staging, setStaging] = useState(false)
  useEffect(() => { setStaging(/^staging-/.test(window.location.hostname)) }, [])
  const openChapter = (ci) => ci === 0 || access === 'member' || staging
  const locked = !openChapter(lesson.chapterIndex) && access !== 'checking'
  const checking = !openChapter(lesson.chapterIndex) && access === 'checking'
  const doneCount = LESSONS.filter((l) => p.done.includes(l.id)).length
  // Signed in: progress is also kept in the account (the dashboard shows it; other devices pick it up).
  const doneIds = LESSONS.filter((l) => p.done.includes(l.id)).map((l) => l.id)
  useSkillProgressSync('powder-xrd', ready, { done: doneIds, total: LESSONS.length, lessonId: lesson.id, lessonTitle: lesson.title }, (theirs) => {
    setP((v) => {
      const add = theirs.filter((id) => lessonById(id) && !v.done.includes(id))
      return add.length ? { ...v, done: [...v.done, ...add] } : v
    })
  })

  // A returning learner of the old eight-step lab keeps their scans and identifications.
  useEffect(() => {
    if (!ready || p.migrated) return
    try {
      const old = JSON.parse(window.localStorage.getItem(OLD_STORE) || 'null')
      setP((v) => ({ ...v, migrated: true, ...(old ? { scans: old.scans || {}, ground: old.ground || {}, mount: old.mount || {}, ids: old.ids || {}, answers: { ...(old.answers || {}), ...v.answers } } : {}) }))
    } catch { setP((v) => ({ ...v, migrated: true })) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // The address names the lesson (#c3-layers); old step links (#bragg) still land in the right place.
  useEffect(() => {
    if (!ready) return
    const read = () => {
      const h = window.location.hash.slice(1)
      const id = lessonById(h) ? h : OLD_STEPS[h]
      if (id) setP((v) => (v.lesson === id ? v : { ...v, lesson: id }))
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])
  useEffect(() => {
    if (ready && window.location.hash.slice(1) !== p.lesson) window.history.replaceState(null, '', '#' + p.lesson)
  }, [p.lesson, ready])

  const go = (id) => {
    if (!lessonById(id)) return
    setP((v) => ({ ...v, lesson: id }))
    setMenu(false)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.closest('.xc-main')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }
  const markDone = (id = lesson.id) => setP((v) => (v.done.includes(id) ? v : { ...v, done: [...v.done, id] }))
  const complete = () => markDone()
  const next = LESSONS[at + 1]
  const prev = LESSONS[at - 1]
  const onNext = () => {
    if (lesson.kind === 'learn') markDone()
    if (next) go(next.id)
  }
  const api = { p, setP, complete, go }
  const View = lesson.View
  const kind = KIND[lesson.kind]

  return (
    <div className="xr-page xc-page">
      <header className="ph xr-hero">
        <div className="ph-in xr-hero-in">
          <Breadcrumbs items={[{ label: 'Courses', href: '/courses' }, { label: 'Powder X-ray diffraction' }]} />
          <h1 className="ph-title xr-title">Powder X-ray diffraction, step by step</h1>
          <p className="xc-hero-lead">From "what is a crystal?" to identifying unknown powders: seven short chapters, each with a 3D demo to play with, a hands-on task and a quick check.</p>
          <p className="xr-meta">
            <span><Icon name="clock" size={16} />About {TOTAL_MIN} minutes</span>
            <span><Icon name="layers" size={16} />{CHAPTERS.length} chapters · {LESSONS.length} lessons</span>
            <span><Icon name="shield" size={16} />Chapter 1 free · all chapters with Scidart Skills</span>
          </p>
        </div>
      </header>

      <div className="xc-layout">
        <nav className={'xc-nav' + (menu ? ' is-open' : '')} aria-label="Chapters">
          <div className="xc-nav-head">
            <button type="button" className="xc-nav-toggle" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              <Icon name="list" size={18} /><span>Chapter {lesson.chapterIndex + 1}: {chapter.title}</span><Icon name={menu ? 'chevron-up' : 'chevron-down'} size={18} />
            </button>
            <ProgressBar value={doneCount} max={LESSONS.length} label={`${doneCount} of ${LESSONS.length} lessons done`} showValue={false} />
          </div>
          <ol className="xc-chapters">
            {CHAPTERS.map((c, ci) => {
              const chDone = c.lessons.every((l) => p.done.includes(l.id))
              const current = ci === lesson.chapterIndex
              return (
                <li key={c.id} className={'xc-chapter' + (current ? ' is-current' : '') + (chDone ? ' is-done' : '')}>
                  <button type="button" className="xc-chapter-btn" onClick={() => go(c.lessons[0].id)} aria-current={current ? 'true' : undefined}>
                    <span className="xc-chapter-num" aria-hidden="true">{chDone ? <Icon name="check" size={15} /> : ci + 1}</span>
                    <span className="xc-chapter-title">{c.title}<small>{c.minutes} min</small></span>
                    {!openChapter(ci) && access !== 'checking' && <Icon name="lock" size={14} className="xc-lock" label="Members only" />}
                  </button>
                  {current && (
                    <ol className="xc-lessons">
                      {c.lessons.map((l) => (
                        <li key={l.id}>
                          <button type="button" className={'xc-lesson-btn' + (l.id === lesson.id ? ' is-current' : '') + (p.done.includes(l.id) ? ' is-done' : '')} aria-current={l.id === lesson.id ? 'step' : undefined} onClick={() => go(l.id)}>
                            <Icon name={p.done.includes(l.id) ? 'check-circle' : KIND[l.kind].icon} size={16} />
                            <span>{l.title}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              )
            })}
          </ol>
          <div className="xc-nav-foot">
            <Button variant="secondary" size="sm" iconStart="book" onClick={() => setGlossary(true)}>Glossary</Button>
            <button type="button" className="xr-reset" onClick={() => setP({ ...INITIAL, migrated: true })}>Start again</button>
          </div>
        </nav>

        <div className="xc-main">
          <article className="xc-lesson" aria-labelledby="xc-title">
            <p className="xc-eyebrow">
              <span>Chapter {lesson.chapterIndex + 1} · {chapter.title}</span>
              <span>Lesson {lesson.indexInChapter + 1} of {chapter.lessons.length}</span>
            </p>
            <div className="xc-title-row">
              <span className={'xc-kind is-' + lesson.kind}><Icon name={kind.icon} size={14} />{kind.label}</span>
              <h2 id="xc-title" className="xc-title" tabIndex={-1} ref={heading}>{lesson.title}</h2>
            </div>
            {checking && <div className="xc-body" aria-busy="true"><Skeleton height={18} /><Skeleton height={18} width="80%" /><Skeleton height={260} /></div>}
            {!locked && !checking && <div className="xc-body" key={lesson.id}><View api={api} done={p.done.includes(lesson.id)} markDone={() => markDone(lesson.id)} /></div>}
            <div hidden={!locked}>
              <p className="xc-p">This chapter is part of Scidart Skills. Chapter 1 is free to try; one subscription opens every chapter of every skill.</p>
              <SkillsPlan offer={offer} monthly={monthly} yearly={yearly} access={access} />
            </div>
            <footer className="xc-foot">
              {prev ? <Button variant="secondary" iconStart="arrow-left" onClick={() => go(prev.id)}>Back</Button> : <span />}
              {locked || checking ? <span /> : next
                ? <Button iconEnd="arrow-right" onClick={onNext}>{next.chapterIndex !== lesson.chapterIndex ? `Start chapter ${next.chapterIndex + 1}: ${next.chapter.title}` : `Next: ${next.title}`}</Button>
                : <Button href="/courses" variant="accent" iconEnd="arrow-right" onClick={() => markDone()}>Explore more courses</Button>}
            </footer>
          </article>
        </div>
      </div>

      <Drawer open={glossary} onClose={() => setGlossary(false)} title="Glossary">
        <dl className="xr-gloss">
          {GLOSSARY.map((g) => (
            <div key={g.term}><dt>{g.term}</dt><dd>{g.text}</dd></div>
          ))}
        </dl>
      </Drawer>
    </div>
  )
}
