// The powder XRD lab (/labs/powder-xrd): eight guided steps, from Bragg's law to naming three
// mystery samples. Progress, answers and scans stay in this browser (localStorage), so a learner can
// leave and come back. Everything is computed here (physics.ts); nothing is sent anywhere.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Breadcrumbs, Button, Drawer, EmptyState, Icon, Notice, ProgressBar, RadioCard, SegmentedToggle, Select, Skeleton, Slider, Table } from '@/design-system'
import BraggScene, { BraggCurve } from './BraggScene'
import CrystalViewer from './CrystalViewer'
import { Diffractometer3D } from './scenes'
import PatternChart from './PatternChart'
import { useReducedMotion, useStoredState } from './hooks'
import {
  allowed, allowedN, braggRatio, dCubic, findPeaks, fmt, hklLabel, indexPeaks, instrumentFwhm, LATTICE_NAMES, LATTICE_RULES,
  MATERIALS, materialById, reflections, scherrerFwhm, scherrerSize, simulateScan, SOURCES, structureFactor2, toRad,
} from './physics'
import { CONTEXT, GLOSSARY, LAB, PREDICTIONS, PROTOCOL, REFLECTIONS, SAMPLES, STEPS, SUMMARY } from './content'
import '../../styles/page-hero.css'
import SkillsPlan from '@/screens/skills/SkillsPlan.jsx'
import { useSkillsAccess } from '@/screens/skills/use-skills-access.js'
import '../../screens/skills/skills-plan.css'
import './xrd.css'

const STORE = 'scidart.lab.powder-xrd.v1'
const INITIAL = { step: 'context', done: [], answers: {}, scans: {}, ground: {}, mount: {}, ids: {} }
const SEEDS = { A: 11, B: 23, C: 37 }
const COUNTS = { '0.5': 6000, '1': 12000, '2': 24000 }
const SIZES = { A: 85, B: 120, C: 150 }
const HIGH_MM = 0.15

/** A sample's scan, recomputed from the settings it was run with (the same data on every visit). */
function scanOf(sampleId, s) {
  const sample = SAMPLES.find((x) => x.id === sampleId)
  return simulateScan({
    material: materialById(sample.material),
    source: SOURCES.find((x) => x.id === s.source) || SOURCES[0],
    start: s.start, end: s.end, step: s.step,
    sizeNm: SIZES[sampleId],
    displacementMm: s.mount === 'bad' ? HIGH_MM : 0,
    peakCounts: COUNTS[s.time] || 12000,
    seed: SEEDS[sampleId],
  })
}

export default function XrdLab({ offer = null, monthly = null, yearly = null }) {
  const [p, setP, ready] = useStoredState(STORE, INITIAL)
  const [glossary, setGlossary] = useState(false)
  const heading = useRef(null)
  const idx = Math.max(0, STEPS.findIndex((s) => s.id === p.step))
  const step = STEPS[idx]
  const doneCount = STEPS.filter((s) => p.done.includes(s.id)).length
  // Step 1 is free; the rest opens with the Scidart Skills membership (the owner, 2026-12-13).
  const access = useSkillsAccess()
  const open = (i) => i === 0 || access === 'member'
  const locked = !open(idx) && access !== 'checking'
  const checking = !open(idx) && access === 'checking'

  // A shared link may open a step (#results); keep the address in step with the lab.
  useEffect(() => {
    if (!ready) return
    const h = window.location.hash.slice(1)
    if (h && STEPS.some((s) => s.id === h) && h !== p.step) setP((v) => ({ ...v, step: h }))
    const onHash = () => {
      const id = window.location.hash.slice(1)
      if (STEPS.some((s) => s.id === id)) setP((v) => (v.step === id ? v : { ...v, step: id }))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])
  useEffect(() => {
    if (!ready) return
    if (window.location.hash.slice(1) !== p.step) window.history.replaceState(null, '', '#' + p.step)
  }, [p.step, ready])

  const go = (id, focus = true) => {
    setP((v) => ({ ...v, step: id }))
    if (focus) requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.closest('.xr-lab')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }
  const complete = (id) => setP((v) => (v.done.includes(id) ? v : { ...v, done: [...v.done, id] }))
  const next = () => {
    if (step.id === 'context' || step.id === 'summary') complete(step.id)
    if (idx < STEPS.length - 1) go(STEPS[idx + 1].id)
  }
  const reset = () => setP({ ...INITIAL })
  const api = { p, setP, complete, go }

  return (
    <div className="xr-page">
      <header className="ph xr-hero">
        <div className="ph-in xr-hero-in">
          <Breadcrumbs items={[{ label: 'Courses', href: '/courses' }, { label: LAB.shortTitle }]} />
          <h1 className="ph-title xr-title">{LAB.title}</h1>
          <p className="xr-meta">
            <span><Icon name="clock" size={16} />About {LAB.minutes} minutes</span>
            <span><Icon name="award" size={16} />{LAB.level}</span>
            <span><Icon name="shield" size={16} />Step 1 free · all steps with Scidart Skills</span>
          </p>
        </div>
      </header>

      <div className="xr-lab">
        <nav className="xr-nav" aria-label="Lab steps">
          <div className="xr-nav-head">
            <p className="xr-nav-title">{LAB.shortTitle}</p>
            <Button variant="secondary" size="sm" iconStart="book" onClick={() => setGlossary(true)}>Glossary</Button>
          </div>
          <ProgressBar value={doneCount} max={STEPS.length} label={`${doneCount} of ${STEPS.length} steps done`} showValue={false} />
          <ol className="xr-steps">
            {STEPS.map((s, i) => {
              const done = p.done.includes(s.id)
              return (
                <li key={s.id}>
                  <button type="button" className={'xr-step' + (s.id === step.id ? ' is-current' : '') + (done ? ' is-done' : '')} aria-current={s.id === step.id ? 'step' : undefined} onClick={() => go(s.id)}>
                    <span className="xr-step-num" aria-hidden="true">{done ? <Icon name="check" size={15} /> : i + 1}</span>
                    <span className="xr-step-label">{s.label}</span>
                    {!open(i) && access !== 'checking' && <Icon name="lock" size={14} className="xr-step-lock" label="Members only" />}
                    {done && <span className="sg-sr">(done)</span>}
                  </button>
                </li>
              )
            })}
          </ol>
          <button type="button" className="xr-reset" onClick={reset}>Start the lab again</button>
        </nav>

        <div className="xr-stage">
        <article className="xr-panel" aria-labelledby="xr-step-title">
          <p className="xr-eyebrow">Step {idx + 1} of {STEPS.length} · {step.label}</p>
          <h2 id="xr-step-title" className="xr-h2" tabIndex={-1} ref={heading}>{step.title}</h2>
          {checking && <div className="xr-body" aria-busy="true"><Skeleton height={18} /><Skeleton height={18} width="80%" /><Skeleton height={240} /></div>}
          {open(idx) && <>
          {step.id === 'context' && <StepContext />}
          {step.id === 'bragg' && <StepBragg {...api} />}
          {step.id === 'planes' && <StepPlanes {...api} />}
          {step.id === 'prediction' && <StepQuestions {...api} id="prediction" list={PREDICTIONS} intro="Commit to an answer first: being wrong before the data is how the data sticks. Each answer explains itself." />}
          {step.id === 'protocol' && <StepProtocol {...api} />}
          {step.id === 'results' && <StepResults {...api} />}
          {step.id === 'reflection' && <StepReflection {...api} />}
          {step.id === 'summary' && <StepSummary {...api} />}
          </>}
          <div hidden={!locked}>
            <SkillsPlan offer={offer} monthly={monthly} yearly={yearly} access={access} />
          </div>
          <div className="xr-foot">
            {idx > 0 ? <Button variant="secondary" iconStart="arrow-left" onClick={() => go(STEPS[idx - 1].id)}>Back</Button> : <span />}
            {locked || checking ? <span /> : idx < STEPS.length - 1
              ? <Button iconEnd="arrow-right" onClick={next}>Continue to {STEPS[idx + 1].label}</Button>
              : <Button href="/courses" variant="accent" iconEnd="arrow-right" onClick={() => complete('summary')}>Explore more courses</Button>}
          </div>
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

/* ---------- 1. Context ---------- */

function StepContext() {
  return (
    <div className="xr-body">
      <p className="xr-lead">{CONTEXT.lead}</p>
      <div className="xr-figure">
        <BraggScene theta={21.65} d={2.087} lambda={1.5406} label="X-rays reflecting from copper's (111) planes at the Bragg angle: the two outgoing waves line up." />
        <p className="xr-cap">X-rays reflecting from copper's (111) planes, 2.09 Å apart, at the Bragg angle. The lower ray travels one extra wavelength (orange), so the two outgoing waves line up and the detector lights.</p>
      </div>
      <ul className="xr-uses">
        {CONTEXT.uses.map((u) => (
          <li key={u.title}><span className="xr-uses-icon"><Icon name={u.icon} size={20} /></span><b>{u.title}</b><span>{u.text}</span></li>
        ))}
      </ul>
      <section className="xr-box" aria-labelledby="xr-you">
        <h3 id="xr-you" className="xr-h3">In this lab you will</h3>
        <ol className="xr-list">{CONTEXT.youWill.map((t) => <li key={t}>{t}</li>)}</ol>
        <p className="xr-note"><Icon name="info" size={16} />{CONTEXT.before}</p>
      </section>
    </div>
  )
}

/* ---------- 2. Bragg's law ---------- */

const PLANE_OPTS = [{ value: '2', label: '2 planes' }, { value: '5', label: '5 planes' }, { value: '30', label: '30 planes' }]

function StepBragg({ p, complete }) {
  const [theta, setTheta] = useState(30)
  const [d, setD] = useState(2.5)
  const [lambda, setLambda] = useState(1.54)
  const [planes, setPlanes] = useState('2')
  const ratio = braggRatio(d, lambda, theta)
  const n = Math.round(ratio)
  const inStep = n >= 1 && Math.abs(ratio - n) < 0.03
  const target = Math.abs(d - 2.09) <= 0.02 && Math.abs(lambda - 1.54) <= 0.02 && Math.abs(ratio - 1) < 0.02
  const solved = p.done.includes('bragg')
  useEffect(() => { if (target) complete('bragg') }, [target, complete])
  return (
    <div className="xr-body">
      <p className="xr-lead">X-rays scatter from every atom. In most directions the scattered waves cancel. They add up only where waves from neighbouring planes arrive in step: when the extra path of the lower ray, <b>2d sin θ</b>, is a whole number of wavelengths. That is Bragg's law, <b>nλ = 2d sin θ</b>.</p>
      <div className="xr-sim">
        <div className="xr-figure">
          <BraggScene theta={theta} d={d} lambda={lambda} planes={Number(planes)} />
          <div className={'xr-readout' + (inStep ? ' is-on' : '')} role="status" aria-live="polite">
            <span>Extra path 2d sin θ = <b>{fmt(2 * d * Math.sin(toRad(theta)), 3)} Å</b> = <b>{fmt(ratio, 2)} λ</b></span>
            <span className="xr-readout-state">{inStep ? `In step: waves add up (n = ${n})` : 'Out of step: waves cancel'}</span>
          </div>
        </div>
        <div className="xr-controls">
          <Slider label="Angle θ" value={theta} min={2} max={88} step={0.05} onChange={setTheta} format={(v) => v.toFixed(2) + '°'} />
          <Slider label="Plane spacing d" value={d} min={1} max={3.5} step={0.01} onChange={setD} format={(v) => v.toFixed(2) + ' Å'} />
          <Slider label="Wavelength λ" value={lambda} min={0.5} max={2.5} step={0.01} onChange={setLambda} format={(v) => v.toFixed(2) + ' Å'} hint="Copper Kα is 1.54 Å; molybdenum Kα is 0.71 Å." />
          <div className="xr-field">
            <span className="sg-label">Planes taking part</span>
            <SegmentedToggle label="Planes taking part" options={PLANE_OPTS} value={planes} onChange={setPlanes} />
          </div>
        </div>
      </div>
      <div className="xr-figure">
        <BraggCurve d={d} lambda={lambda} theta={theta} planes={Number(planes)} />
        <p className="xr-cap">Scattered intensity against θ. With 2 planes (grey) the peaks are broad; with {planes === '2' ? 'more planes' : planes + ' planes (blue)'} they become sharp. A real crystallite has thousands of planes, which is why diffraction peaks are narrow and their positions so precise.</p>
      </div>
      <section className={'xr-task' + (solved ? ' is-done' : '')} aria-labelledby="xr-task-bragg">
        <h3 id="xr-task-bragg" className="xr-h3"><Icon name={solved ? 'check-circle' : 'target'} size={20} />Your task</h3>
        <p>Copper's (111) planes are <b>2.09 Å</b> apart. Set d to 2.09 Å and λ to 1.54 Å (copper Kα), then find the angle θ where the first-order reflection (n = 1) appears.</p>
        {solved
          ? <Notice tone="success" title="Found it: θ ≈ 21.6°, so 2θ ≈ 43.3°">That is exactly where copper's strongest peak sits in a real diffractometer. You will see it again in the Results.</Notice>
          : <p className="xr-hint">Tip: set the spacing and wavelength first, then move θ slowly and watch the orange path and the detector.</p>}
      </section>
    </div>
  )
}

/* ---------- 3. Crystal planes ---------- */

const KINDS = [
  { value: 'sc', label: 'Simple', example: { name: 'α-polonium', a: 3.359 } },
  { value: 'bcc', label: 'BCC', example: { name: 'iron', a: 2.8665 } },
  { value: 'fcc', label: 'FCC', example: { name: 'copper', a: 3.6149 } },
  { value: 'diamond', label: 'Diamond', example: { name: 'silicon', a: 5.4309 } },
  { value: 'rocksalt', label: 'Rock salt', example: { name: 'NaCl', a: 5.6402 } },
]
const HKLS = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [2, 0, 0], [2, 1, 0], [2, 1, 1], [2, 2, 0], [3, 1, 1], [2, 2, 2], [4, 0, 0]]
const ELS = { sc: ['Cu'], bcc: ['Fe'], fcc: ['Cu'], diamond: ['Si'], rocksalt: ['Na+', 'Cl-'] }

function StepPlanes({ p, complete }) {
  const [kind, setKind] = useState('fcc')
  const [hkl, setHkl] = useState([1, 1, 1])
  const ex = KINDS.find((k) => k.value === kind).example
  const N = hkl[0] ** 2 + hkl[1] ** 2 + hkl[2] ** 2
  const d = dCubic(ex.a, ...hkl)
  const ok = allowed(kind, ...hkl)
  const f2 = structureFactor2(kind, ELS[kind], hkl[0], hkl[1], hkl[2], 1 / (2 * d))
  const f2max = structureFactor2(kind, ELS[kind], 0, 0, 0, 1 / (2 * d)) || 1
  const rel = f2 / f2max
  const ladder = allowedN(kind, 20).slice(0, 8)
  const found = (kind === 'fcc' || kind === 'bcc' || kind === 'diamond') && !ok
  const solved = p.done.includes('planes')
  useEffect(() => { if (found) complete('planes') }, [found, complete])
  const tt = 2 * Math.asin(Math.min(1, 1.5406 / (2 * d))) * 180 / Math.PI
  return (
    <div className="xr-body">
      <p className="xr-lead">A crystal contains many families of parallel planes. Each family is named by its <b>Miller indices (hkl)</b>, and each gives one peak, at the angle set by its spacing d. But Bragg's law is not the whole story: in centred cells, extra atoms sit between the planes and can cancel a reflection completely.</p>
      <div className="xr-sim is-cell">
        <div className="xr-figure">
          <CrystalViewer kind={kind} hkl={hkl} label={`${LATTICE_NAMES[kind]} cell with the ${hklLabel(hkl)} planes. Drag or use the arrow keys to turn it.`} />
          <ul className="xr-legend">
            <li><span className="xr-dot is-on" />On the planes: scatter in step</li>
            <li><span className="xr-dot is-half" />Half-way: exactly out of step</li>
            <li><span className="xr-dot is-mid" />In between: partly out of step</li>
          </ul>
        </div>
        <div className="xr-controls">
          <div className="xr-field">
            <span className="sg-label">Lattice</span>
            <SegmentedToggle label="Lattice" options={KINDS} value={kind} onChange={setKind} />
          </div>
          <div className="xr-field">
            <span className="sg-label" id="xr-hkl-label">Planes (hkl)</span>
            <div className="xr-chips" role="group" aria-labelledby="xr-hkl-label">
              {HKLS.map((x) => (
                <button key={x.join('')} type="button" className={'xr-chip' + (x.join() === hkl.join() ? ' is-on' : '') + (allowed(kind, ...x) ? '' : ' is-off')} aria-pressed={x.join() === hkl.join()} onClick={() => setHkl(x)}>{hklLabel(x)}</button>
              ))}
            </div>
          </div>
          <dl className="xr-facts">
            <div><dt>Example</dt><dd>{ex.name}, a = {ex.a} Å</dd></div>
            <div><dt>h² + k² + l²</dt><dd>{N}</dd></div>
            <div><dt>d{hklLabel(hkl)}</dt><dd>{fmt(d, 3)} Å</dd></div>
            <div><dt>2θ with Cu Kα</dt><dd>{fmt(tt, 2)}°</dd></div>
            <div><dt>|F|² (of the most possible)</dt><dd>{rel < 0.001 ? '0, cancelled' : Math.round(rel * 100) + '%'}</dd></div>
          </dl>
          <p className={'xr-verdict' + (ok ? (rel < 0.15 ? ' is-weak' : ' is-yes') : ' is-no')} role="status">
            <Icon name={ok ? 'check-circle' : 'x-circle'} size={18} />
            {ok ? (rel < 0.15 ? 'Allowed, but weak' : 'Gives a peak') : 'No peak: a systematic absence'}
          </p>
          <p className="xr-rule"><b>{LATTICE_NAMES[kind]}:</b> {LATTICE_RULES[kind]}</p>
          <p className="xr-rule">Peaks it shows, in order: {ladder.map((s) => hklLabel(s.hkl)).join(' ')}</p>
        </div>
      </div>
      <section className={'xr-task' + (solved ? ' is-done' : '')} aria-labelledby="xr-task-planes">
        <h3 id="xr-task-planes" className="xr-h3"><Icon name={solved ? 'check-circle' : 'target'} size={20} />Your task</h3>
        <p>Find a family of planes that copper (FCC), iron (BCC) or silicon (diamond) <b>cannot</b> reflect from, and look at where its atoms sit.</p>
        {solved
          ? <Notice tone="success" title="That's a systematic absence">The planes satisfy Bragg's law, but atoms half-way between them scatter exactly out of phase and cancel the peak. Which peaks go missing is how you will tell the lattices apart in the Results. Try silicon's (200), too.</Notice>
          : <p className="xr-hint">Tip: choose FCC, then try (100) or (210). Dimmed buttons are reflections this lattice forbids.</p>}
      </section>
    </div>
  )
}

/* ---------- 4 and 7. Questions ---------- */

export function Question({ q, answer, onAnswer, index }) {
  const [pick, setPick] = useState(answer?.picked || '')
  const [hint, setHint] = useState(false)
  const checked = !!answer
  return (
    <fieldset className="xr-q">
      <legend className="xr-q-text"><span className="xr-q-num">{index}</span>{q.question}</legend>
      <div className="xr-q-opts">
        {q.options.map((o) => (
          <RadioCard
            key={o.id} name={q.id} value={o.id} title={o.text}
            checked={pick === o.id} onChange={() => setPick(o.id)} disabled={checked}
            className={checked && o.id === q.correct ? 'xr-q-right' : checked && o.id === answer.picked ? 'xr-q-wrong' : ''}
          />
        ))}
      </div>
      {!checked && (
        <div className="xr-q-actions">
          <Button size="sm" disabled={!pick} onClick={() => onAnswer({ picked: pick, correct: pick === q.correct })}>Check my answer</Button>
          {q.hint && <Button size="sm" variant="ghost" iconStart="info" onClick={() => setHint((v) => !v)} aria-expanded={hint}>{hint ? 'Hide the hint' : 'Show a hint'}</Button>}
        </div>
      )}
      {!checked && hint && <p className="xr-hint">{q.hint}</p>}
      {checked && (
        <Notice tone={answer.correct ? 'success' : 'warning'} title={answer.correct ? 'Right' : 'Not quite: the answer is ' + q.options.find((o) => o.id === q.correct).text}>
          {q.explain}
        </Notice>
      )}
    </fieldset>
  )
}

export function StepQuestions({ p, setP, complete, id, list, intro }) {
  const all = list.every((q) => p.answers[q.id])
  useEffect(() => { if (all) complete(id) }, [all, id, complete])
  const right = list.filter((q) => p.answers[q.id]?.correct).length
  return (
    <div className="xr-body">
      {intro && <p className="xr-lead">{intro}</p>}
      {list.map((q, i) => (
        <Question key={q.id} q={q} index={i + 1} answer={p.answers[q.id]} onAnswer={(a) => setP((v) => ({ ...v, answers: { ...v.answers, [q.id]: a } }))} />
      ))}
      {all && <p className="xr-score" role="status"><Icon name="award" size={18} />{right} of {list.length} right first time.</p>}
    </div>
  )
}

/* ---------- 5. Protocol ---------- */

const STEP_OPTS = [{ value: '0.01', label: '0.01°' }, { value: '0.02', label: '0.02°' }, { value: '0.05', label: '0.05°' }]
const TIME_OPTS = [{ value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }]

export function StepProtocol({ p, setP, complete }) {
  const reduced = useReducedMotion()
  const [sample, setSample] = useState('A')
  const [source, setSource] = useState('cu')
  const [start, setStart] = useState(20)
  const [end, setEnd] = useState(100)
  const [stepSize, setStepSize] = useState('0.02')
  const [time, setTime] = useState('1')
  const [run, setRun] = useState(null) // {scan, settings, progress}
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const ground = !!p.ground[sample]
  const mount = p.mount[sample] || ''
  const saved = p.scans[sample]
  const n = Math.round((end - start) / Number(stepSize)) + 1
  const minutes = (n * Number(time)) / 60

  const startScan = () => {
    const settings = { source, start, end, step: Number(stepSize), time, mount }
    const scan = scanOf(sample, settings)
    const done = () => {
      setRun({ scan, settings, sample, progress: 1 })
      setP((v) => ({ ...v, scans: { ...v.scans, [sample]: settings } }))
      complete('protocol')
    }
    if (reduced) { done(); return }
    const t0 = performance.now()
    const dur = 6500
    const tick = (now) => {
      const f = Math.min(1, (now - t0) / dur)
      setRun({ scan, settings, sample, progress: f })
      if (f < 1) raf.current = requestAnimationFrame(tick)
      else done()
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(tick)
  }
  const running = run && run.progress < 1 && run.sample === sample
  const shown = run && run.sample === sample ? run : saved ? { scan: scanOf(sample, saved), settings: saved, sample, progress: 1 } : null
  const at = shown ? shown.settings.start + (shown.settings.end - shown.settings.start) * shown.progress : start
  const lam = (SOURCES.find((s) => s.id === (shown ? shown.settings.source : source)) || SOURCES[0]).ka1

  return (
    <div className="xr-body">
      <p className="xr-lead">You have three unknown powders. Measure each one. Real diffraction data is only as good as the sample preparation, so each step below says why it matters.</p>
      <div className="xr-samples" role="radiogroup" aria-label="Sample">
        {SAMPLES.map((s) => (
          <RadioCard key={s.id} name="xr-sample" value={s.id} checked={sample === s.id} onChange={() => setSample(s.id)} title={s.label} description={s.story}
            badge={p.scans[s.id] ? <Badge tone="success" icon="check">Measured</Badge> : s.challenge ? <Badge tone="neutral">Challenge</Badge> : null} />
        ))}
      </div>

      <ol className="xr-protocol">
        <li className={ground ? 'is-done' : ''}>
          <h3 className="xr-h3">{PROTOCOL.grind.title}</h3>
          <p className="xr-why">{PROTOCOL.grind.why}</p>
          {ground ? <p className="xr-ok"><Icon name="check-circle" size={18} />Ground to a fine powder.</p>
            : <Button size="sm" variant="secondary" onClick={() => setP((v) => ({ ...v, ground: { ...v.ground, [sample]: true } }))}>{PROTOCOL.grind.action}</Button>}
        </li>
        <li className={mount ? 'is-done' : ''}>
          <h3 className="xr-h3">{PROTOCOL.mount.title}</h3>
          <p className="xr-why">{PROTOCOL.mount.why}</p>
          <div className="xr-two" role="radiogroup" aria-label="How to level the sample">
            <RadioCard name={'xr-mount-' + sample} value="good" title={PROTOCOL.mount.good} checked={mount === 'good'} onChange={() => setP((v) => ({ ...v, mount: { ...v.mount, [sample]: 'good' } }))} disabled={!ground} />
            <RadioCard name={'xr-mount-' + sample} value="bad" title={PROTOCOL.mount.bad} checked={mount === 'bad'} onChange={() => setP((v) => ({ ...v, mount: { ...v.mount, [sample]: 'bad' } }))} disabled={!ground} />
          </div>
          {mount === 'bad' && <Notice tone="warning">{PROTOCOL.mount.badNote}</Notice>}
        </li>
        <li className={mount ? 'is-done' : ''}>
          <h3 className="xr-h3">{PROTOCOL.source.title}</h3>
          <p className="xr-why">{PROTOCOL.source.why}</p>
          <Select label="X-ray source" options={SOURCES.map((s) => ({ value: s.id, label: s.name }))} value={source} onValueChange={setSource} />
        </li>
        <li>
          <h3 className="xr-h3">{PROTOCOL.scan.title}</h3>
          <p className="xr-why">{PROTOCOL.scan.why}</p>
          <div className="xr-grid2">
            <Slider label="Start 2θ" value={start} min={5} max={40} step={1} onChange={setStart} format={(v) => v + '°'} />
            <Slider label="End 2θ" value={end} min={60} max={140} step={1} onChange={setEnd} format={(v) => v + '°'} />
            <Select label="Step size" options={STEP_OPTS} value={stepSize} onValueChange={setStepSize} />
            <Select label="Counting time per step" options={TIME_OPTS} value={time} onValueChange={setTime} />
          </div>
          <p className="xr-note"><Icon name="clock" size={16} />{n.toLocaleString('en')} steps: about {minutes < 60 ? Math.round(minutes) + ' minutes' : (minutes / 60).toFixed(1) + ' hours'} on a real instrument. Here it takes a few seconds.</p>
        </li>
      </ol>

      <div className="xr-run">
        <Diffractometer3D twoTheta={running || shown ? at : start} running={!!running} high={(shown ? shown.settings.mount : mount) === 'bad'} size="sm" label={`The diffractometer at 2θ = ${Math.round(running || shown ? at : start)}°`} />
        <div className="xr-run-side">
          <Button size="lg" iconStart="play" loading={!!running} disabled={!ground || !mount || !!running} onClick={startScan}>
            {running ? 'Scanning…' : saved ? `Scan ${SAMPLES.find((s) => s.id === sample).label} again` : `Scan ${SAMPLES.find((s) => s.id === sample).label}`}
          </Button>
          {(!ground || !mount) && <p className="xr-hint">Grind and mount the sample first.</p>}
          {saved && !running && <Notice tone="success" title="Scan saved">Measure the other samples too, or go on to the Results to index this one.</Notice>}
        </div>
      </div>
      {shown && <PatternChart scan={shown.scan} lambda={lam} revealTo={shown.progress < 1 ? at : null} label={`${SAMPLES.find((s) => s.id === sample).label} pattern`} />}
    </div>
  )
}

/* ---------- 6. Results ---------- */

const HYPOS = [{ value: 'sc', label: 'Simple' }, { value: 'bcc', label: 'BCC' }, { value: 'fcc', label: 'FCC' }, { value: 'diamond', label: 'Diamond' }]
const LADDERS = { sc: '1 : 2 : 3 : 4 : 5 : 6 : 8 : 9', bcc: '2 : 4 : 6 : 8 : 10 : 12 (1 : 2 : 3 : 4 …)', fcc: '3 : 4 : 8 : 11 : 12 : 16 (1 : 1.33 : 2.67 : 3.67 …)', diamond: '3 : 8 : 11 : 16 : 19 : 24 (1 : 2.67 : 3.67 : 5.33 …)' }

export function StepResults({ p, setP, complete, go }) {
  const measured = SAMPLES.filter((s) => p.scans[s.id])
  const [sample, setSample] = useState(measured[0]?.id || 'A')
  const [hypo, setHypo] = useState('sc')
  const [ref, setRef] = useState('')
  const [feedback, setFeedback] = useState(null)
  const settings = p.scans[sample]
  const source = settings ? SOURCES.find((s) => s.id === settings.source) || SOURCES[0] : SOURCES[0]
  const scan = useMemo(() => (settings ? scanOf(sample, settings) : null), [sample, settings])
  const peaks = useMemo(() => (scan ? findPeaks(scan) : []), [scan])
  const idx = useMemo(() => indexPeaks(peaks, source.ka1, hypo), [peaks, source, hypo])
  const refMat = ref ? materialById(ref) : null
  const sticks = useMemo(() => (refMat && settings ? reflections(refMat, source.ka1, settings.end).filter((r) => r.twoTheta >= settings.start).map((r) => ({ tt: r.twoTheta, I: r.I })) : null), [refMat, settings, source])
  const consistent = idx.spread != null && idx.spread < 0.03 && idx.rows.every((r) => r.a != null)
  const identified = p.ids[sample]
  useEffect(() => { setFeedback(null); setRef(p.ids[sample] ? SAMPLES.find((s) => s.id === sample).material : '') /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sample])

  if (!measured.length) {
    return (
      <div className="xr-body">
        <EmptyState icon="chart" title="No scans yet" action={<Button onClick={() => go('protocol')} iconEnd="arrow-right">Go to the Protocol</Button>}>
          Run at least one sample in the Protocol, then come back to index it.
        </EmptyState>
      </div>
    )
  }

  const check = () => {
    const truth = SAMPLES.find((s) => s.id === sample).material
    if (ref === truth) {
      setP((v) => ({ ...v, ids: { ...v.ids, [sample]: true } }))
      if (sample === 'A') complete('results')
      setFeedback({ ok: true })
    } else setFeedback({ ok: false })
  }
  const first = idx.rows[0]?.sin2 || 1

  return (
    <div className="xr-body">
      <p className="xr-lead">Indexing means giving each peak its (hkl). For a cubic crystal, sin²θ is proportional to h² + k² + l², so the <b>ratios</b> of sin²θ follow a ladder that is different for each lattice. Choose a lattice: if it is the right one, every peak gives the same lattice parameter a.</p>
      {measured.length > 1 && (
        <div className="xr-field">
          <span className="sg-label">Sample</span>
          <SegmentedToggle label="Sample" options={measured.map((s) => ({ value: s.id, label: s.label }))} value={sample} onChange={setSample} />
        </div>
      )}
      {settings.mount === 'bad' && <Notice tone="warning" title="This sample was mounted slightly high">Expect every peak to sit a little low, and a to come out a little large. See the Reflection step for why.</Notice>}
      <PatternChart
        scan={scan} lambda={source.ka1}
        peaks={peaks.map((tt, i) => ({ tt, label: consistent && idx.rows[i].hkl ? hklLabel(idx.rows[i].hkl) : 'P' + (i + 1) }))}
        sticks={sticks} stickLabel={refMat ? `Reference sticks: ${refMat.name} (${refMat.formula})` : ''}
        label={`${SAMPLES.find((s) => s.id === sample).label}: ${peaks.length} peaks found`}
      />

      <div className="xr-field">
        <span className="sg-label">Try a lattice</span>
        <SegmentedToggle label="Try a lattice" options={HYPOS} value={hypo} onChange={setHypo} />
        <p className="xr-rule">Its h² + k² + l² ladder: {LADDERS[hypo]}</p>
      </div>
      <Table label="Peak table">
        <caption className="sg-sr">Peaks of {SAMPLES.find((s) => s.id === sample).label}, indexed as {LATTICE_NAMES[hypo]}</caption>
        <thead>
          <tr><th scope="col">Peak</th><th scope="col" className="is-end">2θ (°)</th><th scope="col" className="is-end">d (Å)</th><th scope="col" className="is-end">sin²θ</th><th scope="col" className="is-end">Ratio to first</th><th scope="col">(hkl)</th><th scope="col" className="is-end">a (Å)</th></tr>
        </thead>
        <tbody>
          {idx.rows.map((r, i) => (
            <tr key={i}>
              <td>P{i + 1}</td>
              <td className="is-end">{fmt(r.twoTheta, 2)}</td>
              <td className="is-end">{fmt(r.d, 4)}</td>
              <td className="is-end">{fmt(r.sin2, 5)}</td>
              <td className="is-end">{fmt(r.sin2 / first, 3)}</td>
              <td>{r.hkl ? hklLabel(r.hkl) : '–'}</td>
              <td className="is-end">{r.a != null ? fmt(r.a, 4) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className={'xr-verdict' + (consistent ? ' is-yes' : ' is-no')} role="status">
        <Icon name={consistent ? 'check-circle' : 'x-circle'} size={18} />
        {idx.mean != null
          ? consistent
            ? `Consistent: a = ${fmt(idx.mean, 4)} Å (all peaks within ${fmt(idx.spread, 4)} Å)`
            : `Not consistent: a ranges over ${fmt(idx.spread, 3)} Å. Try another lattice.`
          : 'No peaks to index.'}
      </p>

      <section className="xr-box" aria-labelledby="xr-id">
        <h3 id="xr-id" className="xr-h3">Identify the sample</h3>
        <p>Pick the reference material that matches: its sticks appear on the pattern, so you can compare positions and heights.</p>
        <div className="xr-refs">
          {MATERIALS.map((m) => (
            <RadioCard key={m.id} name={'xr-ref-' + sample} value={m.id} checked={ref === m.id} onChange={() => { setRef(m.id); setFeedback(null) }}
              title={`${m.name}`} description={`${m.formula} · ${LATTICE_NAMES[m.kind]}`} meta={`a = ${m.a} Å`} disabled={!!identified} />
          ))}
        </div>
        {!identified && <Button disabled={!ref} onClick={check}>Check my identification</Button>}
        {(identified || feedback?.ok) && <Notice tone="success" title={`${SAMPLES.find((s) => s.id === sample).label} is ${materialById(SAMPLES.find((s) => s.id === sample).material).name}`}>{successText(sample)}</Notice>}
        {feedback && !feedback.ok && <Notice tone="warning" title="Not a match yet">{hintText(sample, consistent, hypo)}</Notice>}
      </section>
    </div>
  )
}

function successText(sample) {
  if (sample === 'A') return 'FCC with a ≈ 3.615 Å and the (111) peak strongest: copper. Now try Samples B and C, which hide a twist each.'
  if (sample === 'B') return 'Diamond cubic, a ≈ 5.431 Å. The missing (200) and (222) peaks were the giveaway: plain FCC would have shown them.'
  return 'Rock salt KCl, a ≈ 6.293 Å. K⁺ and Cl⁻ scatter almost equally, so the odd peaks vanish and the pattern pretends to be simple cubic with half the cell. The Reflection step explains it.'
}

function hintText(sample, consistent, hypo) {
  if (!consistent) return 'First find the lattice that makes every peak give the same a. Compare the "Ratio to first" column with each ladder.'
  if (sample === 'C' && hypo === 'sc') return 'Simple cubic with a ≈ 3.15 Å fits the peaks, but nothing in the database is simple cubic with that a. What if the true cell were twice as big, and some peaks were too weak to see? Look for a rock-salt compound with a ≈ 6.3 Å.'
  if (sample === 'B' && hypo === 'fcc') return 'Check the ratios again: is there a peak at 1.33 × the first? If (200) is missing, FCC is not the full story.'
  return 'Compare your lattice parameter with the "a =" of each reference, and check the sticks line up with every peak.'
}

/* ---------- 7. Reflection ---------- */

function StepReflection(props) {
  const [size, setSize] = useState(20)
  const lam = 1.5406
  const tt = 43.3
  const inst = instrumentFwhm(tt)
  const fw = Math.hypot(inst, scherrerFwhm(size, lam, tt))
  const back = scherrerSize(fw, inst, lam, tt)
  return (
    <div className="xr-body">
      <section className="xr-box" aria-labelledby="xr-scherrer">
        <h3 id="xr-scherrer" className="xr-h3">Peak width tells you the crystallite size</h3>
        <p>Small crystallites have few planes, and (as you saw with Bragg's law) few planes give broad peaks. The Scherrer equation turns the width into a size: <b>τ = Kλ / (β cos θ)</b>. Change the size and watch copper's (111) peak.</p>
        <div className="xr-sim">
          <ScherrerPeak size={size} />
          <div className="xr-controls">
            <Slider label="Crystallite size" value={size} min={3} max={200} step={1} onChange={setSize} format={(v) => v + ' nm'} />
            <dl className="xr-facts">
              <div><dt>Peak width (FWHM)</dt><dd>{fmt(fw, 3)}°</dd></div>
              <div><dt>Instrument's own width</dt><dd>{fmt(inst, 3)}°</dd></div>
              <div><dt>Size from Scherrer</dt><dd>{back ? fmt(back, 0) + ' nm' : '–'}</dd></div>
            </dl>
            <p className="xr-note"><Icon name="info" size={16} />Above about 100 nm the broadening is lost in the instrument's own width, so Scherrer can only say "large". Strain broadens peaks too: separate the two with a Williamson–Hall plot.</p>
          </div>
        </div>
      </section>
      <StepQuestions {...props} id="reflection" list={REFLECTIONS} />
    </div>
  )
}

export function ScherrerPeak({ size }) {
  const W = 420
  const H = 200
  const lo = 41.3
  const hi = 45.3
  const lam = 1.5406
  const shape = (sz) => {
    const w = Math.hypot(instrumentFwhm(43.3), scherrerFwhm(sz, lam, 43.3))
    const w2 = Math.hypot(instrumentFwhm(43.42), scherrerFwhm(sz, lam, 43.42))
    let d = ''
    for (let i = 0; i <= 240; i++) {
      const x = lo + ((hi - lo) * i) / 240
      const pk = (x0, ww, a) => { const t = (x - x0) / ww; return a * (0.5 / (1 + 4 * t * t) + 0.5 * Math.exp(-4 * Math.LN2 * t * t)) }
      // area kept constant, so a broad peak is also lower
      const y = (pk(43.297, w, 1) + pk(43.415, w2, 0.5)) * (0.08 / w)
      d += (i ? 'L' : 'M') + ((i / 240) * (W - 20) + 10).toFixed(1) + ' ' + (H - 24 - Math.min(1.05, y / 1.5) * (H - 40)).toFixed(1)
    }
    return d
  }
  return (
    <svg className="xr-scherrer" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Copper (111) peak for ${size} nm crystallites, compared with large crystals`}>
      <path className="xr-trace is-ref" d={shape(200)} />
      <path className="xr-trace" d={shape(size)} />
      {[42, 43, 44, 45].map((t) => <text key={t} className="xr-tick" x={((t - lo) / (hi - lo)) * (W - 20) + 10} y={H - 6} textAnchor="middle">{t}°</text>)}
      <text className="xr-tick" x={W - 12} y={16} textAnchor="end">grey: 200 nm crystals</text>
    </svg>
  )
}

/* ---------- 8. Summary ---------- */

export function StepSummary({ p }) {
  const found = SAMPLES.filter((s) => p.ids[s.id])
  return (
    <div className="xr-body">
      <section className="xr-box" aria-labelledby="xr-your">
        <h3 id="xr-your" className="xr-h3">Your results</h3>
        {found.length ? (
          <ul className="xr-results">
            {SAMPLES.map((s) => {
              const m = materialById(s.material)
              return <li key={s.id} className={p.ids[s.id] ? 'is-done' : ''}><Icon name={p.ids[s.id] ? 'check-circle' : 'minus'} size={18} /><b>{s.label}</b>{p.ids[s.id] ? `${m.name} (${m.formula}), ${LATTICE_NAMES[m.kind]}, a = ${m.a} Å` : 'not identified yet'}</li>
            })}
          </ul>
        ) : <p>Identify at least Sample A in the Results to see your findings here.</p>}
      </section>
      <section aria-labelledby="xr-take">
        <h3 id="xr-take" className="xr-h3">Key ideas</h3>
        <ol className="xr-list">{SUMMARY.takeaways.map((t) => <li key={t}>{t}</li>)}</ol>
      </section>
      <section aria-labelledby="xr-eq">
        <h3 id="xr-eq" className="xr-h3">Equations to keep</h3>
        <dl className="xr-eqs">{SUMMARY.equations.map((e) => <div key={e.name}><dt>{e.name}</dt><dd>{e.eq}</dd></div>)}</dl>
      </section>
      <section aria-labelledby="xr-next">
        <h3 id="xr-next" className="xr-h3">Keep going</h3>
        <ul className="xr-next">
          {SUMMARY.next.map((n) => (
            <li key={n.href}><a href={n.href} className="xr-next-card" data-track={'lab-xrd-next-' + n.href.split('/').pop()}><b>{n.title}</b><span>{n.text}</span><Icon name="arrow-right" size={16} /></a></li>
          ))}
        </ul>
      </section>
    </div>
  )
}
