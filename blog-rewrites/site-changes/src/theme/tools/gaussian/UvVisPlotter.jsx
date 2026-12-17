import { useMemo, useState } from 'react'
import { Button, Notice, Table } from '@/design-system'
import { Panel, Chart, Num, Results, download, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseGaussianLog } from './lib.js'
import { uvCurve, curvePeaks } from '../orca/lib.js'
import { SAMPLE_TDDFT } from './samples.js'

/** "energy(eV or nm) oscillator-strength" pairs, for states from somewhere else. */
function parsePairs(text) {
  return text.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number))
    .filter((p) => p.length >= 2 && isFinite(p[0]) && isFinite(p[1]) && p[0] > 0)
    .map(([a, f], i) => {
      const ev = a > 50 ? 1239.84198 / a : a // over 50 is read as nm
      return { n: i + 1, label: `State ${i + 1}`, ev, nm: 1239.84198 / ev, cm: ev * 8065.543937, f }
    })
}

export default function UvVisPlotter() {
  const [text, ui] = useLogInput({ label: 'a Gaussian TD-DFT log', samples: [{ label: 'Load an example (formaldehyde)', text: SAMPLE_TDDFT }] })
  const [sigma, setSigma] = useState('0.4')
  const [shift, setShift] = useState('0')
  const [from, setFrom] = useState('150')
  const [to, setTo] = useState('700')
  const t = useDebounced(text, 300)

  const data = useMemo(() => {
    if (!t.trim()) return null
    const r = parseGaussianLog(t)
    if (r.excited?.length) return { states: r.excited, source: 'your Gaussian log', isG: r.isGaussian }
    const p = parsePairs(t)
    return { states: p, source: 'the pairs you pasted', isG: r.isGaussian }
  }, [t])

  const s = Math.max(0.01, parseFloat(sigma) || 0.4)
  const sh = parseFloat(shift) || 0
  const x0 = Math.min(parseFloat(from) || 150, parseFloat(to) || 700)
  const x1 = Math.max(parseFloat(from) || 150, parseFloat(to) || 700)
  const states = data?.states || []
  const bright = states.filter((x) => x.f > 0)
  const curve = useMemo(() => (bright.length ? uvCurve(bright, { sigmaEV: s, fromNm: x0, toNm: x1, step: Math.max(0.25, (x1 - x0) / 1400), shiftEV: sh }) : []), [data, s, x0, x1, sh])
  const peaks = curve.length ? curvePeaks(curve, 0.08) : []
  const strongest = bright.length ? bright.reduce((a, b) => (b.f > a.f ? b : a)) : null

  function csv() {
    download('uv-vis-spectrum.csv', 'wavelength_nm,epsilon_L_mol-1_cm-1\n' + curve.map((p) => `${+p[0].toFixed(3)},${+p[1].toFixed(3)}`).join('\n') + '\n', 'text/csv')
  }

  return (
    <>
      <Panel title="Your TD-DFT log">
        {ui}
        <p className="qt-hint">Needs a Gaussian job with TD, for example <code className="qt-inline-code">#P CAM-B3LYP/6-31+G(d) TD(NStates=10)</code>. You can also paste two columns: energy (eV, or nm above 50) and oscillator strength f.</p>
      </Panel>
      <Panel title="Plot settings">
        <div className="qt-row is-tight">
          <Num label="Band width σ (eV)" value={sigma} onChange={setSigma} min="0.01" step="0.05" hint="0.3–0.5 eV looks like a solution spectrum" />
          <Num label="Shift (eV)" value={shift} onChange={setShift} step="0.05" hint="To line up with an experiment; say so if you use it" />
          <Num label="From (nm)" value={from} onChange={setFrom} min="10" />
          <Num label="To (nm)" value={to} onChange={setTo} min="10" />
        </div>
      </Panel>
      {data && !states.length && data.isG && <Notice tone="warning">No excited states in this log. It needs a TD-DFT job (TD or TDA).</Notice>}
      {data && !states.length && !data.isG && t.trim() && <Notice tone="warning">This does not look like a Gaussian log with excited states. Paste the log, or two columns of energy and oscillator strength.</Notice>}
      {states.length > 0 && !bright.length && <Notice tone="warning">Every state has f = 0, so there is nothing to absorb. Dark states (often n→π* or triplets) do not show in a UV-Vis spectrum.</Notice>}
      {bright.length > 0 && (
        <>
          <Results items={[
            { label: 'States', value: `${states.length}`, hint: `${bright.length} with f > 0, from ${data.source}` },
            { label: 'λmax (strongest state)', value: `${(1239.84198 / (strongest.ev + sh)).toFixed(1)} nm`, hint: `f = ${strongest.f.toFixed(4)}` },
            peaks.length > 0 && { label: 'Band maxima', value: peaks.map((p) => `${p[0].toFixed(0)}`).join(', ') + ' nm', hint: 'after broadening' },
          ]} />
          <Chart title="UV-Vis spectrum" filename="uv-vis-spectrum" xLabel="Wavelength (nm)" yLabel="ε (L mol⁻¹ cm⁻¹)"
            series={[{ label: 'Absorption', points: curve }]} xRange={[x0, x1]} legend={false} />
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          <Table label="Excited states">
            <thead><tr><th>State</th><th>Symmetry</th><th>E (eV)</th><th>λ (nm)</th><th>f</th></tr></thead>
            <tbody>{states.map((x) => (
              <tr key={x.n}>
                <td>{x.n}</td><td>{x.sym || '–'}</td><td>{(x.ev + sh).toFixed(4)}</td>
                <td>{(1239.84198 / (x.ev + sh)).toFixed(1)}</td>
                <td>{x.f.toFixed(4)}{x.f === 0 ? ' (dark)' : ''}</td>
              </tr>
            ))}</tbody>
          </Table>
          <p className="qt-hint">Gaussian bands on an energy scale: ε(ν̃) = 1.3063×10⁸ · f/σ · exp(−((ν̃−ν̃ᵢ)/σ)²), summed over the states and plotted against wavelength. TD-DFT errors of a few tenths of an eV are normal, and charge-transfer states need a range-separated functional such as CAM-B3LYP or ωB97X-D.</p>
        </>
      )}
    </>
  )
}
