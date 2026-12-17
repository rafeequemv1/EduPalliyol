import { useMemo, useState } from 'react'
import { Button, Notice, SegmentedToggle, Table } from '@/design-system'
import { Panel, Chart, Num, Results, download, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseGaussianLog } from './lib.js'
import { irCurve } from '../orca/lib.js'
import { SAMPLE_WATER } from './samples.js'

/** Scale factors people actually use, so the field is not a blank guess. */
const SCALES = [
  ['B3LYP/6-31G(d)', 0.961], ['B3LYP/6-311+G(d,p)', 0.967], ['M06-2X/6-31G(d)', 0.947],
  ['ωB97X-D/6-31G(d)', 0.949], ['PBE0/def2-TZVP', 0.956], ['HF/6-31G(d)', 0.899],
]

/** "frequency intensity" pairs, for a spectrum that did not come from a log. */
const parsePairs = (text) => text.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number))
  .filter((p) => p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).map(([freq, int], i) => ({ mode: i + 1, freq, int }))

export default function IrPlotter() {
  const [text, ui] = useLogInput({ label: 'a Gaussian log with Freq', samples: [{ label: 'Load an example (water)', text: SAMPLE_WATER }] })
  const [fwhm, setFwhm] = useState('20')
  const [scale, setScale] = useState('1')
  const [from, setFrom] = useState('400')
  const [to, setTo] = useState('4000')
  const [show, setShow] = useState('abs')
  const [kind, setKind] = useState('ir')
  const t = useDebounced(text, 300)

  const data = useMemo(() => {
    if (!t.trim()) return null
    const r = parseGaussianLog(t)
    if (r.freqs.length) {
      const peaks = r.freqs.map((f, i) => ({ mode: i + 1, freq: f.freq, int: kind === 'raman' ? f.raman : f.ir, red: f.red }))
      return { peaks: peaks.filter((p) => p.int != null), all: r.freqs, source: 'your Gaussian log', hasRaman: r.freqs.some((f) => f.raman != null), isG: r.isGaussian }
    }
    const p = parsePairs(t)
    return { peaks: p, all: [], source: 'the pairs you pasted', hasRaman: false, isG: r.isGaussian }
  }, [t, kind])

  const sc = parseFloat(scale) || 1
  const w = Math.max(1, parseFloat(fwhm) || 20)
  const x0 = Math.min(parseFloat(from) || 400, parseFloat(to) || 4000)
  const x1 = Math.max(parseFloat(from) || 400, parseFloat(to) || 4000)
  const real = (data?.peaks || []).filter((p) => p.freq > 0)
  const imaginary = (data?.all || []).filter((f) => f.freq < 0)
  const curve = useMemo(() => (real.length ? irCurve(real, { fwhm: w, from: x0, to: x1, step: Math.max(0.5, (x1 - x0) / 1800), scale: sc }) : []), [data, w, x0, x1, sc])
  const max = Math.max(1e-12, ...curve.map((p) => p[1]))
  const pts = show === 'abs' ? curve.map(([x, y]) => [x, y / max]) : curve.map(([x, y]) => [x, 100 * Math.pow(10, -y / max)])
  const top = [...real].sort((a, b) => b.int - a.int).slice(0, 12)

  function csv() {
    download('gaussian-spectrum.csv', `wavenumber_cm-1,${show === 'abs' ? 'absorbance_normalised' : 'transmittance_percent'}\n` + pts.map((p) => p.map((v) => +v.toFixed(5)).join(',')).join('\n') + '\n', 'text/csv')
  }

  return (
    <>
      <Panel title="Your frequency log">
        {ui}
        <p className="qt-hint">Needs a Gaussian job with Freq (Opt Freq is fine). For Raman add Freq=Raman. You can also paste two columns: frequency (cm⁻¹) and intensity.</p>
      </Panel>
      <Panel title="Plot settings">
        <div><SegmentedToggle label="Spectrum" options={[{ value: 'ir', label: 'IR' }, { value: 'raman', label: 'Raman' }]} value={kind} onChange={setKind} /></div>
        <div className="qt-row is-tight">
          <Num label="Line width, FWHM (cm⁻¹)" value={fwhm} onChange={setFwhm} min="1" />
          <Num label="Frequency scale factor" value={scale} onChange={setScale} min="0.5" step="0.001" hint="1 = unscaled" />
          <Num label="From (cm⁻¹)" value={from} onChange={setFrom} min="0" />
          <Num label="To (cm⁻¹)" value={to} onChange={setTo} min="0" />
        </div>
        <div className="qt-actions">
          {SCALES.map(([name, v]) => <Button key={name} size="sm" variant={Math.abs(sc - v) < 1e-9 ? 'primary' : 'ghost'} onClick={() => setScale(String(v))}>{name} · {v}</Button>)}
        </div>
        <div><SegmentedToggle label="Show" options={[{ value: 'abs', label: 'Absorbance' }, { value: 'trans', label: 'Transmittance' }]} value={show} onChange={setShow} /></div>
      </Panel>
      {kind === 'raman' && data && !data.hasRaman && data.all.length > 0 && <Notice tone="warning">This log has no Raman activities. Re-run the frequency job with Freq=Raman.</Notice>}
      {data && !real.length && data.isG && <Notice tone="warning">No vibrational frequencies in this log. It needs a Freq job.</Notice>}
      {data && !real.length && !data.isG && t.trim() && <Notice tone="warning">This does not look like a Gaussian log. Paste the log, or two columns of frequency and intensity.</Notice>}
      {imaginary.length > 0 && <Notice tone="warning" title="Imaginary frequencies left out of the spectrum">{imaginary.map((f) => `${Math.abs(f.freq).toFixed(1)}i`).join(', ')} cm⁻¹. The structure is not a minimum: a real IR spectrum needs one.</Notice>}
      {real.length > 0 && (
        <>
          <Results items={[
            { label: 'Bands', value: String(real.length), hint: `from ${data.source}` },
            { label: 'Strongest band', value: `${(top[0].freq * sc).toFixed(1)} cm⁻¹`, hint: `${top[0].int.toFixed(2)} ${kind === 'raman' ? 'Å⁴/amu' : 'km/mol'}` },
            sc !== 1 && { label: 'Scale factor', value: sc.toFixed(3), hint: 'applied to every frequency' },
          ]} />
          <Chart title={`${kind === 'raman' ? 'Raman' : 'IR'} spectrum`} filename="gaussian-spectrum" xLabel="Wavenumber (cm⁻¹)" yLabel={show === 'abs' ? 'Intensity (normalised)' : 'Transmittance (%)'}
            series={[{ label: kind === 'raman' ? 'Raman' : 'IR', points: pts }]} xRange={[x0, x1]} reverseX yRange={show === 'abs' ? [0, 1.05] : [0, 102]} legend={false} />
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          <Table label="Strongest bands">
            <thead><tr><th>Mode</th><th>Frequency (cm⁻¹)</th>{sc !== 1 && <th>Scaled</th>}<th>{kind === 'raman' ? 'Raman activity (Å⁴/amu)' : 'IR intensity (km/mol)'}</th></tr></thead>
            <tbody>{top.map((p) => <tr key={p.mode}><td>{p.mode}</td><td>{p.freq.toFixed(2)}</td>{sc !== 1 && <td>{(p.freq * sc).toFixed(1)}</td>}<td>{p.int.toFixed(2)}</td></tr>)}</tbody>
          </Table>
          <p className="qt-hint">Lorentzian bands, each scaled to its computed intensity, summed and then normalised. Harmonic frequencies come out a few per cent too high, which is what the scale factor corrects. Say in your paper which factor you used.</p>
        </>
      )}
    </>
  )
}
