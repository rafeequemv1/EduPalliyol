// Mounts an interactive tool written in a lesson's text (`[tool:xrd/c3-find]`, lesson-tools.js).
//
// RichDoc renders on the server as well as in the browser, and these tools are 3D scenes and
// charts that need a browser. So the server draws a box of the right size and nothing else, and
// the tool is fetched and mounted after the page hydrates. The box keeps the lesson from jumping
// when it arrives.
import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { LESSON_TOOLS } from './lesson-tools.js'

const Placeholder = ({ label }) => <div className="pg-tool is-loading" role="img" aria-label={label} />

export default function LessonTool({ name, id }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  // One lazy component per tool, kept across renders so switching lessons doesn't refetch it.
  const Tool = useMemo(() => {
    const load = LESSON_TOOLS[name]
    return load ? lazy(load) : null
  }, [name])
  if (!Tool || !mounted) return <Placeholder label="Interactive demo, loading" />
  return (
    <div className="pg-tool">
      <Suspense fallback={<Placeholder label="Interactive demo, loading" />}>
        <Tool id={id} />
      </Suspense>
    </div>
  )
}
