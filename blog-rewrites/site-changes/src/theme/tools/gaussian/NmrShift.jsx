import { useMemo, useState } from 'react'
import { Button, Notice, Select, Table } from '@/design-system'
import { Panel, Num, Results, download, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseGaussianLog } from './lib.js'
import { SAMPLE_NMR } from './samples.js'

/**
 * TMS shieldings for the usual method/basis pairs, so a beginner has a reference to start from.
 * δ = σ(TMS) − σ(sample), so the reference must come from the same method, basis and solvent.
 */
const REFERENCES = [
  { value: 'b3lyp-6311', label: 'B3LYP/6-311+G(2d,p), gas phase', H: 31.97, C: 184.77 },
  { value: 'b3lyp-6311gdp', label: 'B3LYP/6-311G(d,p), gas phase', H: 32.18, C: 189.67 },
  { value: 'mpw1pw91', label: 'mPW1PW91/6-311+G(2d,p), gas phase', H: 31.88, C: 186.45 },
  { value: 'wb97xd', label: 'ωB97X-D/6-311+G(2d,p), gas phase', H: 31.76, C: 187.31 },
  { value: 'custom', label: 'My own TMS values', H: null, C: null },
]

export default function NmrShift() {
  const [text, ui] = useLogInput({ label: 'a Gaussian NMR log', samples: [{ label: 'Load an example (methanol)', text: SAMPLE_NMR }] })
  const [ref, setRef] = useState('b3lyp-6311')
  const [refH, setRefH] = useState('31.97')
  const [refC, setRefC] = useState('184.77')
  const [scale, setScale] = useState('1')
  const t = useDebounced(text, 300)

  const chosen = REFERENCES.find((r) => r.value === ref)
  const sH = ref === 'custom' ? parseFloat(refH) : chosen.H
  const sC = ref === 'custom' ? parseFloat(refC) : chosen.C
  const k = parseFloat(scale) || 1

  const data = useMemo(() => {
    if (!t.trim()) return null
    const r = parseGaussianLog(t)
    return { nmr: r.nmr || [], isG: r.isGaussian }
  }, [t])

  const rows = useMemo(() => (data?.nmr || []).map((a) => {
    const refShield = a.el === 'H' ? sH : a.el === 'C' ? sC : null
    return { ...a, delta: refShield != null && isFinite(refShield) ? (refShield - a.iso) * k : null }
  }), [data, sH, sC, k])

  const byElement = useMemo(() => {
    const m = {}
    for (const r of rows) (m[r.el] = m[r.el] || []).push(r)
    return m
  }, [rows])

  function csv() {
    download('nmr-shifts.csv', 'atom,element,shielding_ppm,shift_ppm\n' + rows.map((r) => `${r.atom},${r.el},${r.iso},${r.delta == null ? '' : r.delta.toFixed(3)}`).join('\n') + '\n', 'text/csv')
  }

  return (
    <>
      <Panel title="Your NMR log">
        {ui}
        <p className="qt-hint">Needs a Gaussian job with NMR, for example <code className="qt-inline-code">#P B3LYP/6-311+G(2d,p) NMR</code>. Gaussian uses the GIAO method by default.</p>
      </Panel>
      <Panel title="Reference (TMS)">
        <Select label="TMS shieldings" value={ref} onValueChange={(v) => { setRef(v); const r = REFERENCES.find((x) => x.value === v); if (r.H != null) { setRefH(String(r.H)); setRefC(String(r.C)) } }} options={REFERENCES.map((r) => ({ value: r.value, label: r.label }))} />
        <div className="qt-row is-tight">
          <Num label="σ(TMS) for ¹H (ppm)" value={refH} onChange={(v) => { setRefH(v); setRef('custom') }} />
          <Num label="σ(TMS) for ¹³C (ppm)" value={refC} onChange={(v) => { setRefC(v); setRef('custom') }} />
          <Num label="Linear scaling factor" value={scale} onChange={setScale} step="0.01" hint="1 = none" />
        </div>
        <p className="qt-hint">δ = σ(TMS) − σ(atom). The reference must come from the same method, basis set and solvent as your molecule, or the shifts are meaningless. The values above are typical published ones — compute your own TMS for work you will publish.</p>
      </Panel>
      {data && !rows.length && data.isG && <Notice tone="warning">No magnetic shielding tensors in this log. Add NMR to the route line.</Notice>}
      {data && !rows.length && !data.isG && t.trim() && <Notice tone="warning">This does not look like a Gaussian NMR log.</Notice>}
      {rows.length > 0 && (
        <>
          <Results items={[
            { label: 'Atoms with shieldings', value: String(rows.length), hint: Object.entries(byElement).map(([el, l]) => `${l.length} ${el}`).join(', ') },
            byElement.H && { label: '¹H range', value: `${Math.min(...byElement.H.map((r) => r.delta)).toFixed(2)} – ${Math.max(...byElement.H.map((r) => r.delta)).toFixed(2)} ppm` },
            byElement.C && { label: '¹³C range', value: `${Math.min(...byElement.C.map((r) => r.delta)).toFixed(1)} – ${Math.max(...byElement.C.map((r) => r.delta)).toFixed(1)} ppm` },
          ]} />
          <Table label="Chemical shifts">
            <thead><tr><th>Atom</th><th>Element</th><th>Shielding σ (ppm)</th><th>Anisotropy</th><th>Shift δ (ppm)</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.atom}>
                <td>{r.atom}</td><td>{r.el}</td><td>{r.iso.toFixed(4)}</td><td>{r.aniso.toFixed(2)}</td>
                <td>{r.delta == null ? <span className="qt-dim">no TMS reference for {r.el}</span> : r.delta.toFixed(r.el === 'H' ? 3 : 2)}</td>
              </tr>
            ))}</tbody>
          </Table>
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          <p className="qt-hint">Equivalent atoms (the three hydrogens of a methyl group, for example) should be averaged before you compare with an experiment, because they rotate freely in solution. Where conformers matter, Boltzmann-average their shifts.</p>
        </>
      )}
    </>
  )
}
