// One step of the powder XRD simulation, mounted inside a course lesson's text
// (`[tool:xrd/c3-find]`, RichDoc › LessonTool). The standalone course (/labs/powder-xrd) keeps its
// hero, chapter rail and paywall; this has none of them, because the EzyCourse lesson around it
// already says where the learner is and already decides who may see it.
//
// It shares the course's localStorage store, so a sample scanned here is still scanned in the
// standalone simulation, and the other way round.
import { useRef } from 'react'
import { useStoredState } from './hooks'
import { LESSONS, lessonById } from './chapters'
import './xrd.css'
import './course.css'

const STORE = 'scidart.course.powder-xrd.v2'
const INITIAL = { lesson: LESSONS[0].id, done: [], answers: {}, scans: {}, ground: {}, mount: {}, ids: {}, counts: {}, migrated: false }

/** `id` names the step (a lesson id of chapters.jsx: c1-count, c3-find, c6-samples…). */
export default function XrdTool({ id = '' }) {
  const [p, setP, ready] = useStoredState(STORE, INITIAL)
  const host = useRef(null)
  const lesson = lessonById(id)

  // An unknown step is a typo in the lesson text, not something to show a learner a broken box for.
  if (!lesson) return null
  if (!ready) return <div className="xc-tool is-loading" aria-busy="true" />

  // A Try-it step may send the learner to another one (api.go). Inside a lesson there is nowhere to
  // go, so it opens that step of the standalone simulation in a new tab instead.
  const go = (to) => {
    if (!lessonById(to) || typeof window === 'undefined') return
    window.open('/labs/powder-xrd#' + to, '_blank', 'noopener')
  }
  const markDone = (which = lesson.id) => setP((v) => (v.done.includes(which) ? v : { ...v, done: [...v.done, which] }))
  const api = { p, setP, complete: () => markDone(), go }
  const View = lesson.View

  return (
    <div className="xr-page xc-page xc-tool" ref={host}>
      <div className="xc-body">
        <View api={api} done={p.done.includes(lesson.id)} markDone={() => markDone(lesson.id)} />
      </div>
    </div>
  )
}
