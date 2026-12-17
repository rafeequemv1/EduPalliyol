import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Notice, Select, Table } from '@/design-system'
import { Panel, Num, Results, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseGaussianLog } from './lib.js'
import { bonds, centred, eigenSym3 } from '../shared/geom.js'
import { SAMPLE_WATER, SAMPLE_NH3_PLANAR } from './samples.js'

/** Atom colours and radii, enough to tell the elements apart. */
const STYLE = { H: ['#e8e8e8', 9], C: ['#4a4a4a', 14], N: ['#2f63c4', 14], O: ['#cc3b2f', 14], F: ['#4fb36b', 12], S: ['#d2b037', 16], Cl: ['#4fb36b', 15], P: ['#d2873a', 16], Br: ['#a0522d', 16] }
const styleOf = (el) => STYLE[el] || ['#8a7fb8', 15]

/** The two directions the molecule is most spread out in, so it is never seen edge-on. */
function projection(atoms, view) {
  if (view !== 'auto') {
    const map = { xy: [[1, 0, 0], [0, 1, 0]], xz: [[1, 0, 0], [0, 0, 1]], yz: [[0, 1, 0], [0, 0, 1]] }
    return map[view]
  }
  const c = centred(atoms)
  const cov = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (const a of c) { const v = [a.x, a.y, a.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cov[i][j] += v[i] * v[j] }
  const { vectors } = eigenSym3(cov) // ascending: the last two spread most
  return [vectors[2], vectors[1]]
}

export default function NormalModes() {
  const [text, ui] = useLogInput({
    label: 'a Gaussian log with Freq',
    samples: [{ label: 'Water (3 modes)', text: SAMPLE_WATER }, { label: 'Planar NH₃ (one imaginary)', text: SAMPLE_NH3_PLANAR }],
  })
  const [mode, setMode] = useState('0')
  const [amp, setAmp] = useState('0.6')
  const [view, setView] = useState('auto')
  const [playing, setPlaying] = useState(true)
  const [phase, setPhase] = useState(0)
  const raf = useRef(0)
  const t = useDebounced(text, 300)

  const r = useMemo(() => (t.trim() ? parseGaussianLog(t) : null), [t])
  const atoms = r?.lastGeom || null
  const modes = useMemo(() => (r?.freqs || []).filter((f) => f.disp?.length), [r])
  const i = Math.min(parseInt(mode, 10) || 0, Math.max(0, modes.length - 1))
  const current = modes[i] || null
  const a = Math.max(0, Math.min(2, parseFloat(amp) || 0.6))

  useEffect(() => {
    if (!playing || !current) return undefined
    let last = performance.now()
    const tick = (now) => { setPhase((p) => p + (now - last) / 420); last = now; raf.current = requestAnimationFrame(tick) }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing, current])

  const [u, v] = useMemo(() => (atoms ? projection(atoms, view) : [[1, 0, 0], [0, 1, 0]]), [atoms, view])
  const draw = useMemo(() => {
    if (!atoms || !current) return null
    const disp = current.disp
    const k = Math.sin(phase) * a
    const moved = atoms.map((at, n) => ({
      el: at.el,
      x: at.x + (disp[n]?.[0] || 0) * k,
      y: at.y + (disp[n]?.[1] || 0) * k,
      z: at.z + (disp[n]?.[2] || 0) * k,
    }))
    const flat = moved.map((at) => ({ el: at.el, px: at.x * u[0] + at.y * u[1] + at.z * u[2], py: at.x * v[0] + at.y * v[1] + at.z * v[2] }))
    // Scale to the box using the undisplaced structure plus the full swing, so nothing jumps.
    const extreme = atoms.flatMap((at, n) => [-1, 1].map((s) => ({
      px: (at.x + (disp[n]?.[0] || 0) * s * a) * u[0] + (at.y + (disp[n]?.[1] || 0) * s * a) * u[1] + (at.z + (disp[n]?.[2] || 0) * s * a) * u[2],
      py: (at.x + (disp[n]?.[0] || 0) * s * a) * v[0] + (at.y + (disp[n]?.[1] || 0) * s * a) * v[1] + (at.z + (disp[n]?.[2] || 0) * s * a) * v[2],
    })))
    const xs = extreme.map((p) => p.px), ys = extreme.map((p) => p.py)
    const pad = 0.8
    const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad
    const minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad
    const W = 460, H = 320
    const s = Math.min(W / (maxX - minX || 1), H / (maxY - minY || 1))
    const cx = (p) => (p - (minX + maxX) / 2) * s + W / 2
    const cy = (p) => H / 2 - (p - (minY + maxY) / 2) * s
    return { W, H, pts: flat.map((p) => ({ el: p.el, x: cx(p.px), y: cy(p.py) })), links: bonds(atoms) }
  }, [atoms, current, phase, a, u, v])

  return (
    <>
      <Panel title="Your frequency log">
        {ui}
        <p className="qt-hint">Needs a Gaussian Freq job. The displacement vectors are printed by default; <code className="qt-inline-code">Freq=HPModes</code> prints them more precisely and works here too.</p>
      </Panel>
      {r && !modes.length && r.isGaussian && <Notice tone="warning">No normal modes with displacement vectors in this log. Run a Freq job, and do not use <code className="qt-inline-code">Freq=NoRaman</code> with a compressed output.</Notice>}
      {r && !r.isGaussian && t.trim() && <Notice tone="warning">This does not look like a Gaussian log.</Notice>}
      {modes.length > 0 && current && (
        <>
          <Panel title="The mode to watch">
            <div className="qt-row is-tight">
              <Select label="Mode" value={String(i)} onValueChange={setMode}
                options={modes.map((m, n) => ({ value: String(n), label: `${n + 1}: ${m.freq < 0 ? `${Math.abs(m.freq).toFixed(1)}i` : m.freq.toFixed(1)} cm⁻¹${m.ir != null ? ` · IR ${m.ir.toFixed(1)}` : ''}${m.freq < 0 ? ' — imaginary' : ''}` }))} />
              <Num label="Amplitude" value={amp} onChange={setAmp} min="0" max="2" step="0.1" hint="How far the atoms swing" />
              <Select label="View" value={view} onValueChange={setView} options={[{ value: 'auto', label: 'Best fit' }, { value: 'xy', label: 'XY plane' }, { value: 'xz', label: 'XZ plane' }, { value: 'yz', label: 'YZ plane' }]} />
            </div>
            <div className="qt-actions">
              <Button size="sm" variant="secondary" iconStart={playing ? 'pause' : 'play'} onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</Button>
              {!playing && <Button size="sm" variant="ghost" onClick={() => setPhase((p) => p + 0.4)}>Step</Button>}
            </div>
          </Panel>
          <Results items={[
            { label: 'Frequency', value: current.freq < 0 ? `${Math.abs(current.freq).toFixed(2)}i cm⁻¹` : `${current.freq.toFixed(2)} cm⁻¹`, hint: current.freq < 0 ? 'imaginary: a downhill direction' : undefined },
            current.ir != null && { label: 'IR intensity', value: `${current.ir.toFixed(2)} km/mol` },
            current.red != null && { label: 'Reduced mass', value: `${current.red.toFixed(4)} amu` },
          ]} />
          {draw && (
            <figure className="qt-modefig">
              <svg viewBox={`0 0 ${draw.W} ${draw.H}`} className="qt-mode-svg" role="img" aria-label={`Animation of the normal mode at ${current.freq.toFixed(1)} wavenumbers`}>
                <rect x="0" y="0" width={draw.W} height={draw.H} fill="var(--surface-sunken, transparent)" rx="10" />
                {draw.links.map(([x, y]) => <line key={`${x}-${y}`} x1={draw.pts[x].x} y1={draw.pts[x].y} x2={draw.pts[y].x} y2={draw.pts[y].y} stroke="var(--ink-muted)" strokeWidth="4" strokeLinecap="round" opacity="0.55" />)}
                {draw.pts.map((p, n) => {
                  const [fill, rad] = styleOf(p.el)
                  return <g key={n}><circle cx={p.x} cy={p.y} r={rad} fill={fill} stroke="var(--ink)" strokeWidth="1.2" /><text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={p.el === 'H' ? '#333' : '#fff'}>{p.el}</text></g>
                })}
              </svg>
              <figcaption className="qt-hint">The atoms swing along the mode&rsquo;s displacement vectors. The amplitude is for looking at, not a physical one.</figcaption>
            </figure>
          )}
          {current.freq < 0 && <Notice tone="warning" title="This mode is imaginary">Watch which atoms move: that is the direction the structure wants to go. For a minimum, follow it with the imaginary frequency fixer. For a transition state, exactly one imaginary mode is right — and it should move the bonds that break and form.</Notice>}
          <Table label="All modes">
            <thead><tr><th>Mode</th><th>Frequency (cm⁻¹)</th><th>IR (km/mol)</th><th>Reduced mass (amu)</th><th></th></tr></thead>
            <tbody>{modes.map((m, n) => (
              <tr key={n} className={n === i ? 'is-highlight' : undefined}>
                <td>{n + 1}</td>
                <td>{m.freq < 0 ? `${Math.abs(m.freq).toFixed(2)}i` : m.freq.toFixed(2)}</td>
                <td>{m.ir == null ? '–' : m.ir.toFixed(2)}</td>
                <td>{m.red == null ? '–' : m.red.toFixed(4)}</td>
                <td>{n === i ? <span className="qt-dim">watching</span> : <Button size="sm" variant="ghost" onClick={() => setMode(String(n))}>Watch</Button>}</td>
              </tr>
            ))}</tbody>
          </Table>
        </>
      )}
    </>
  )
}
