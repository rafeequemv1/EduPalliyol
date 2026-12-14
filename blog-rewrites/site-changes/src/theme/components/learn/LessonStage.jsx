import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Notice, Skeleton } from '@/design-system'
import { completeLesson, completeLessonPart, getLessonBody, lessonHref, lessonRefusal, lessonTokens } from '@data/learn-api'
import { GateStage, PasswordStage, SignInStage } from './GateStage.jsx'
import { anchorOf } from '@data/learn-anchor'
import { lessonBodyQuery, playbackQuery } from '../../../portal/queries'
import { mediaErrorAction } from './media-refresh.js'
import { CHUNKS, preloadRenderer } from './renderer-chunks.js'
import { Stage } from './renderers/LessonView.jsx'
import {
  firstPart, firstUnfinished, partLabel, partOpen, partRefusal, partsDoneOf, partsRecorded, partSteps, partsUnsupported, readsLessonPlayback, stageNeedsPlayback,
} from './lesson-parts.js'
import '@/screens/learn.css'
import '@/components/player/live-lesson.css'
import './lesson-parts.css'

// The open lesson: its gate first (what the state said, with drip timers applied), then its body
// (GET …/lessons/{key}, which checks again on the server) and, in parallel when the outline says it
// plays something, its signed links (GET …/playback, refetched at refreshAt), then the renderer for its
// type. Heartbeats are the parent's (useLessonBeats), passed down as `beats`; a reader's handle
// (`ref` → { goTo(anchor) }) becomes `placeRef.current = { apply(anchor) }` so the watch page's one
// resume prompt can take it back to where the person stopped. The lesson's files and
// its description show under the lesson (the watch page's Resources and Overview tabs), not here.
//
// Every lesson type has one slot in RENDERERS (the outline's `type`): text, pdf, slide (PPT and
// slides), ebook, audio and video, download (files), assignment, survey and quiz (graded, the quiz
// app), embedded, live and scorm. A type with no renderer yet (ai) says so instead of failing.

// Each kind's renderer is its own chunk (./renderer-chunks.js), loaded when a lesson of that kind
// opens.
const VideoLesson = lazy(CHUNKS.media)
const QuizLesson = lazy(CHUNKS.graded)
const ScormLesson = lazy(CHUNKS.scorm)
const reading = (name) => lazy(() => CHUNKS.reading().then((m) => ({ default: m[name] })))
const TextLesson = reading('TextLesson')
const DocumentLesson = reading('DocumentLesson')
const DownloadLesson = reading('DownloadLesson')
const EmbedLesson = reading('EmbedLesson')
const LiveLesson = reading('LiveLesson')

// Code from an older copy of the site: a tab (or a phone's app screen) opened before the site was
// published again asks for a chunk the new copy no longer has. React keeps the failed import, so
// only a reload fetches the new code.
const staleCode = (error) => /dynamically imported module|module script|Importing a module|Unable to preload CSS/i.test(String(error?.message ?? ''))

/** Reloads the page once by itself (not again within a minute, so a real outage can't loop). */
function reloadOnce() {
  try {
    const key = 'ln-stale-reload'
    const last = Number(window.sessionStorage.getItem(key) || 0)
    if (Date.now() - last < 60000) return false
    window.sessionStorage.setItem(key, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

/**
 * A renderer that fails while drawing (a document or e-book file that can't be fetched, a chunk
 * that can't load) shows the lesson-level Failed card; the curriculum rail, header and lesson
 * navigation around the stage stay usable. "Try again" draws it once more (and refetches links).
 * Old code (the site was published since the page opened) reloads the page once by itself, and
 * otherwise offers Reload instead of Try again.
 */
class StageBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    if (staleCode(error)) reloadOnce()
  }

  render() {
    if (!this.state.error) return this.props.children
    if (staleCode(this.state.error)) {
      return (
        <Stage width="md">
          <Notice tone="info" title="This lesson was updated" action={<Button size="sm" variant="secondary" onClick={() => window.location.reload()}>Reload</Button>}>
            The site was updated since this page opened. Reload to get the new version.
          </Notice>
        </Stage>
      )
    }
    const retry = () => { this.setState({ error: null }); this.props.onRetry?.() }
    return (
      <Stage width="md">
        <Notice tone="danger" title="This lesson couldn’t open" action={<Button size="sm" variant="secondary" onClick={retry}>Try again</Button>}>
          {this.state.error?.message && this.state.error.message !== 'Failed to fetch' ? this.state.error.message : 'Its file couldn’t load. Check your connection and try again.'}
        </Notice>
      </Stage>
    )
  }
}

const MEDIA = new Set(['video', 'audio'])

/**
 * What the stage shows while a lesson's body, links or renderer chunk load. A video holds the
 * player's own box (the same size the player will take), so switching lessons never collapses
 * the stage and pushes the page around; anything else keeps the plain skeleton.
 */
function StageHold({ type }) {
  if (type === 'video') {
    return (
      <div className="ln-body" aria-busy="true" aria-label="Loading the lesson">
        <figure className="ln-figure lv-video"><div data-placeholder="" className="hp-root" /></figure>
      </div>
    )
  }
  return <Skeleton height={360} radius="var(--radius-xl)" />
}

const DOCUMENTS = new Set(['pdf', 'slide', 'ebook'])

export const GateNotice = GateStage

// A lock the server answered that the state didn't show: shown, and the state is read again once.
function ServerLock({ details, onLocked, ...rest }) {
  const gate = { state: 'locked', reason: details.reason || 'access', unlocksAt: details.unlocksAt, blockedBy: details.blockedBy, path: details.reason === 'path_locked' ? details.path : undefined }
  useEffect(() => { onLocked?.(details) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <GateNotice gate={gate} {...rest} />
}

const PasswordGate = PasswordStage

function Failed({ error, onRetry, title = 'This lesson couldn’t open' }) {
  const retry = !error?.status || error.status >= 500
  return (
    <Notice tone="danger" title={title} action={retry ? <Button size="sm" variant="secondary" onClick={onRetry}>Try again</Button> : null}>
      {error?.message || 'Something went wrong. Try again in a minute.'}
    </Notice>
  )
}

/**
 * A media error refetches the links once per lesson open (this hook lives in the stage, which is
 * keyed by the lesson, not in the player, which new links remount); after that the error shows.
 */
function useMediaErrors(refetch) {
  const guard = useRef({ refreshed: false })
  const [failed, setFailed] = useState(false)
  return {
    failed,
    onError: (error) => { if (mediaErrorAction(guard.current, error) === 'refresh') refetch(); else setFailed(true) },
    onRetry: () => { guard.current.refreshed = false; setFailed(false); refetch() },
  }
}

function Renderer(props) {
  return (
    <StageBoundary onRetry={props.onRefresh}>
      <Suspense fallback={<StageHold type={props.type} />}>
        <RendererFor {...props} />
      </Suspense>
    </StageBoundary>
  )
}

function RendererFor({ courseId, lesson, type, body, content, playback, progress, seekLimit, beats, placeRef, onMedia, onEnded, onUpdate, onPopups, onRefresh, signedIn, startSec, resumeSec = null }) {
  // A reader's handle (ref → { goTo(anchor) }) is the watch page's place: its resume prompt applies the anchor.
  const ref = useCallback((h) => {
    if (!placeRef) return
    placeRef.current = h ? { apply: (a) => { if (a) h.goTo(a) } } : null
  }, [placeRef])
  const props = { courseId, lesson, body: { ...body, content }, playback, beats, progress, onUpdate, onPopups, signedIn, ref }
  const media = useMediaErrors(onRefresh)
  if (MEDIA.has(type)) {
    // Not keyed by the signed link: new links keep the player's place (VideoLesson).
    return (
      <VideoLesson
        playback={playback}
        lesson={lesson}
        audio={type === 'audio'}
        startAt={startSec ?? (lesson.player?.resume === false ? 0 : resumeSec ?? mediaStart(progress, type))}
        seekLimit={seekLimit}
        beats={beats}
        onMedia={onMedia}
        onEnded={onEnded}
        onError={media.onError}
        failed={media.failed}
        onRetry={media.onRetry}
      />
    )
  }
  const render = RENDERERS[type]
  if (render) return render({ ...props, onRefresh })
  return <Stage width="md"><Notice tone="info" title="This lesson can’t open here yet">{type === 'ai' ? 'AI practice lessons open in the app for now.' : 'Lessons of this kind don’t play on this site yet.'}</Notice></Stage>
}

/** Where media reopens: its typed anchor's second (any device), else the kept position. */
const mediaStart = (progress, type) => {
  const a = anchorOf(progress, type)
  return a && 'sec' in a ? a.sec : progress.positionSec || 0
}

// The renderer of each non-media lesson type (video and audio play above, on the media player).
const RENDERERS = {
  text: (p) => <TextLesson {...p} />,
  pdf: (p) => <DocumentLesson {...p} />,
  slide: (p) => <DocumentLesson {...p} />,
  ebook: (p) => <DocumentLesson {...p} />,
  download: (p) => <DownloadLesson {...p} />,
  embedded: (p) => <EmbedLesson {...p} />,
  live: (p) => <LiveLesson {...p} />,
  scorm: (p) => <ScormLesson courseId={p.courseId} lesson={p.lesson} playback={p.playback} signedIn={p.signedIn} onUpdate={p.onUpdate} onRefresh={p.onRefresh} />,
  quiz: (p) => <QuizLesson courseId={p.courseId} lesson={p.lesson} onUpdate={p.onUpdate} onPopups={p.onPopups} />,
  survey: (p) => <QuizLesson courseId={p.courseId} lesson={p.lesson} onUpdate={p.onUpdate} onPopups={p.onPopups} />,
  assignment: (p) => <QuizLesson courseId={p.courseId} lesson={p.lesson} onUpdate={p.onUpdate} onPopups={p.onPopups} />,
}

// DRM without the plan: 403 PLAN_REQUIRED (library.drm_inactive; the key isn't sent).
const drmOff = (e) => e?.code === 'PLAN_REQUIRED' || e?.code === 'library.drm_inactive'
const DrmOff = () => <Notice tone="info" title="This protected video can’t play right now">The school’s video protection is switched off. Ask the school to switch it back on.</Notice>

const partPlays = (part) => MEDIA.has(part.type) || DOCUMENTS.has(part.type) || part.type === 'embedded' || part.type === 'scorm'

function Part({ index, part, courseId, lesson, ...rest }) {
  const plays = partPlays(part)
  const playback = useQuery({ ...playbackQuery(courseId, lesson.key, index), enabled: plays })
  return (
    <section className="pg-stack-sm" aria-label={part.title || `Part ${index + 1}`}>
      {part.title && <h2 className="t-heading-3">{part.title}</h2>}
      {plays && playback.isPending ? <Skeleton height={240} radius="var(--radius-lg)" /> : plays && playback.isError ? (drmOff(playback.error) ? <DrmOff /> : <Failed error={playback.error} onRetry={() => playback.refetch()} />) : (
        <Renderer {...rest} courseId={courseId} lesson={lesson} type={part.type} content={part.content || {}} body={{ type: part.type }} playback={playback.data} onRefresh={() => playback.refetch()} />
      )}
    </section>
  )
}

/**
 * A multiple lesson on a platform that speaks parts (QA #366): one part at a time under a pill row
 * ("Part 3 of 4", each pill ticked when done), Previous and Next between them. Next marks the part
 * done (POST …/parts/{part}/complete) and opens the next; on the last part it is "Complete lesson",
 * which completes the lesson. With the lesson's partsInOrder setting a part opens once the parts
 * before it are done (the platform refuses it otherwise). If the last part's answer leaves the
 * lesson incomplete, it says which part is left and opens it. Only a signed-in learner records
 * parts; anyone else (a free preview) just moves between them. Where the platform doesn't record
 * parts (no count in the outline), they are kept for the visit and the last one completes the lesson.
 */
export function PartSteps({ parts, lesson, progress, signedIn, onUpdate, courseId, common }) {
  const count = parts.length
  // `doneHere`: a part's answer in this visit completed the lesson (any part: done out of order, the
  // lesson completes on the part that was left, not only the last), before `progress` catches up.
  const [doneHere, setDoneHere] = useState(false)
  const complete = progress?.state === 'done' || doneHere
  // `local`: the parts done in this visit when the platform doesn't record parts (no count in the
  // outline: an older platform, or a release from before the count; or a 404 from the part write).
  const [local, setLocal] = useState(() => (partsRecorded(lesson) ? null : []))
  const done = local ? [...new Set([...partsDoneOf(progress, count), ...local])].sort((x, y) => x - y) : partsDoneOf(progress, count)
  const inOrder = signedIn && lesson.settings?.partsInOrder === true
  const [current, setCurrent] = useState(() => firstPart(count, partsDoneOf(progress, count), complete))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [finished, setFinished] = useState(false)
  const at = Math.min(current, count - 1)
  const steps = partSteps({ count, done, inOrder, current: at, complete })
  const last = at === count - 1
  // The last part is done but the lesson isn't: an earlier part is still to do.
  const unfinished = last && steps[at].done && !complete ? firstUnfinished(count, done) : null
  const go = (i) => { setError(''); setCurrent(i) }
  const sendTo = (missing) => {
    if (missing == null) return
    setError(`Finish part ${missing + 1} first.`)
    setCurrent(missing)
  }
  const next = async () => {
    setError('')
    if (unfinished != null) { go(unfinished); return }
    if (!signedIn || steps[at].done) {
      if (last) setFinished(true)
      else setCurrent(at + 1)
      return
    }
    setBusy(true)
    try {
      let update = null
      let visitOnly = local !== null
      if (!visitOnly) {
        try {
          update = await completeLessonPart(courseId, lesson.key, at)
        } catch (e) {
          if (!partsUnsupported(e)) throw e
          visitOnly = true
        }
      }
      if (visitOnly) {
        // The parts done stay in this visit; the last part completes the lesson once the rest are done.
        const after = [...done, at]
        setLocal(after)
        if (last) {
          const missing = firstUnfinished(count, after)
          if (missing != null) { sendTo(missing); return }
          update = await completeLesson(courseId, lesson.key)
        }
      }
      if (update?.lesson) onUpdate?.(update)
      // Any part's answer can complete the lesson (parts done out of order): say so and stop here.
      if (update?.lesson && (update.lesson.state === 'done' || update.lesson.completed === true)) {
        setDoneHere(true)
        setFinished(true)
        return
      }
      // The last part's answer says whether the lesson completed: if not, an earlier part is left.
      if (last && update?.lesson && update.lesson.state !== 'done' && update.lesson.completed !== true) {
        const list = Array.isArray(update.lesson.partsDone) ? update.lesson.partsDone : [...done, at]
        sendTo(firstUnfinished(count, list) ?? firstUnfinished(count, done))
        return
      }
    } catch (e) {
      setError(partRefusal(e))
      return
    } finally {
      setBusy(false)
    }
    if (last) setFinished(true)
    else setCurrent(at + 1)
  }
  const nextLabel = unfinished != null ? 'Go to unfinished part' : last ? 'Complete lesson' : 'Next part'
  // Once the lesson completed in this visit there is nothing to go on to: no Next.
  const showNext = !(complete && finished) && (!last || (signedIn && !complete))
  return (
    <div className="lp-parts">
      {complete && finished && (
        <Notice tone="success" title="Lesson complete">{`All ${count} parts of “${lesson.title}” are done.`}</Notice>
      )}
      <nav className="lp-nav" aria-label="Lesson parts">
        <p className="lp-count" aria-live="polite">Part {at + 1} of {count}</p>
        <ol className="lp-steps">
          {steps.map((s) => (
            <li key={s.index}>
              <button
                type="button"
                className={`lp-pill${s.current ? ' is-current' : ''}${s.done ? ' is-done' : ''}`}
                aria-current={s.current ? 'step' : undefined}
                disabled={s.locked || busy}
                title={s.locked ? 'Finish the parts before this one first' : undefined}
                onClick={() => go(s.index)}
              >
                <span className="lp-pill-mark" aria-hidden="true">{s.done ? '✓' : s.locked ? '•' : s.index + 1}</span>
                <span className="lp-pill-text">{partLabel(parts[s.index], s.index)}</span>
                <span className="sg-sr">{s.done ? ', done' : s.locked ? ', locked' : ''}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <Part key={at} index={at} part={parts[at]} {...common} />
      <div className="lp-foot">
        <Button variant="secondary" iconStart="arrow-left" disabled={at === 0 || busy} onClick={() => go(at - 1)}>Previous part</Button>
        {!last && <span className="lp-next-name t-body-sm t-muted">Next: {partLabel(parts[at + 1], at + 1)}</span>}
        {showNext && (
          <Button iconEnd={last && unfinished == null ? 'check' : 'arrow-right'} loading={busy} disabled={busy || (!last && !partOpen(at + 1, { done: [...done, at], inOrder, complete }))} onClick={next}>
            {busy ? 'Saving…' : nextLabel}
          </Button>
        )}
      </div>
      {error && <p className="t-body-sm sg-field-error" role="alert">{error}</p>}
    </div>
  )
}

// `startSec`: a shared link's ?t= (explicit: it wins over where the media would resume).
// resumeSec: the second the page's "Pick up where you left off" names (the anchor it read when the
// lesson opened), so the player starts where the prompt says even after the progress is read again
// (QA #1331); null: the progress's own.
export default function LessonStage({ courseId, slug, lesson, gate, state, progress, seekLimit, beats, placeRef, onMedia, onEnded, onUpdate, onPopups, onLocked, gateInfo, startSec = null, resumeSec = null }) {
  const qc = useQueryClient()
  const signedIn = Boolean(state.viewer?.signedIn)
  const here = lessonHref(slug, lesson.key)
  const needsPassword = lesson.password && !lessonTokens.get(courseId, lesson.key)
  const open = gate.state === 'open' || (gate.reason === 'password' && !needsPassword)
  const bodyOptions = lessonBodyQuery(courseId, lesson.key, lesson.body)
  const body = useQuery({ ...bodyOptions, enabled: open && !needsPassword })
  const playback = useQuery({ ...playbackQuery(courseId, lesson.key), enabled: open && !needsPassword && readsLessonPlayback(lesson) })
  const [unlocking, setUnlocking] = useState({ pending: false, error: '' })
  // The renderer's chunk loads alongside the body and playback, not after them.
  useEffect(() => { if (open) preloadRenderer(lesson.type) }, [open, lesson.type])

  const unlock = async (password) => {
    setUnlocking({ pending: true, error: '' })
    try {
      const data = await getLessonBody(courseId, lesson.key, { password })
      qc.setQueryData(bodyOptions.queryKey, data)
      // Links a refused token failed to fetch are read again with the new one.
      void qc.resetQueries({ queryKey: ['learn', 'playback', courseId, lesson.key] })
      setUnlocking({ pending: false, error: '' })
    } catch (e) {
      setUnlocking({ pending: false, error: e?.code === 'course.lesson_password_wrong' || e?.status === 403 ? e.message || 'That password isn’t right.' : e?.message || 'That didn’t work. Try again.' })
    }
  }

  // A token the server no longer takes (the password was changed, it ran out: QA #517) asks for the
  // password again, from the body read or the links' read, until a new password answers. The wire
  // code is FORBIDDEN, never the key: lessonRefusal reads the answer. The token is dropped after the
  // render, never during it: dropping it tells the watch page (its gates), and a store update while
  // rendering is React's "cannot update a component while rendering a different component".
  const passwordLesson = Boolean(lesson.password) || gate.reason === 'password'
  const bodyRefusal = body.isError ? lessonRefusal(body.error, passwordLesson) : null
  // A multiple lesson's parts read their links themselves (Part): watched here, never fetched here.
  const partList = body.data?.type === 'multiple' && Array.isArray(body.data.parts) ? body.data.parts : []
  const partLinks = useQueries({ queries: partList.map((p, i) => ({ ...playbackQuery(courseId, lesson.key, i), enabled: false })) })
  const linksRefused = [playback, ...partLinks.filter((_, i) => partPlays(partList[i] || {}))].some((q) => q.isError && lessonRefusal(q.error, passwordLesson) === 'password')
  const refusedToken = signedIn && (bodyRefusal === 'password' || linksRefused)
  useEffect(() => {
    if (refusedToken) lessonTokens.clear(courseId, lesson.key)
  }, [refusedToken, courseId, lesson.key])

  if (gate.state === 'locked' && gate.reason !== 'password') return <GateStage gate={gate} lesson={lesson} state={state} slug={slug} here={here} info={gateInfo} />
  // Signed out, a password lesson asks to sign in first: the platform refuses a visitor's password.
  if (lesson.password && !signedIn && !body.data) return <SignInStage here={here} />
  if (refusedToken) return <PasswordGate onOpen={unlock} pending={unlocking.pending} error={unlocking.error || 'Enter the password again.'} />
  if (needsPassword && !body.data) return <PasswordGate onOpen={unlock} pending={unlocking.pending} error={unlocking.error} />
  if (body.isPending) return <StageHold type={lesson.type} />
  if (body.isError) {
    const e = body.error
    // The server's gate is the truth: a lock the state didn't predict (expired access, a refund).
    if (bodyRefusal === 'lock') {
      return <ServerLock details={e.details || {}} onLocked={onLocked} lesson={lesson} state={state} slug={slug} here={here} info={gateInfo} />
    }
    return <Failed error={e} onRetry={() => body.refetch()} />
  }
  if (stageNeedsPlayback(lesson) && playback.isPending) return <StageHold type={lesson.type} />
  if (stageNeedsPlayback(lesson) && playback.isError) {
    const e = playback.error
    if (drmOff(e)) return <DrmOff />
    return <Failed error={e} onRetry={() => playback.refetch()} title="This lesson’s media couldn’t load" />
  }

  const data = body.data || {}
  const content = data.content && typeof data.content === 'object' ? data.content : {}
  const common = { courseId, lesson, progress, seekLimit, beats, placeRef, onMedia, onEnded, onUpdate, onPopups, signedIn, startSec, resumeSec }
  const parts = data.type === 'multiple' ? data.parts || [] : null
  return (
    <div className="ln-body">
      {parts ? (
        !parts.length ? <Notice tone="info" title="This lesson has no parts yet">Your teacher is still adding them.</Notice>
          : <PartSteps parts={parts} lesson={lesson} progress={progress} signedIn={signedIn} onUpdate={onUpdate} courseId={courseId} common={common} />
      ) : (
        <Renderer {...common} type={data.type || lesson.type} body={data} content={content} playback={playback.data} onRefresh={() => playback.refetch()} />
      )}
    </div>
  )
}
