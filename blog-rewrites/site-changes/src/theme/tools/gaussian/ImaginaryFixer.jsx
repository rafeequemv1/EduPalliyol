import { useMemo, useState } from 'react'
import { Notice, Select, SegmentedToggle, Table, TextField } from '@/design-system'
import { Panel, CodeOut, Num, Results, useDebounced } from '../qe/parts.jsx'
import { toXYZ, countsOf, hill } from '../orca/lib.js'
import { parseGaussianLog, displaceAlong, writeGjf, routeLevel } from './lib.js'
import { useLogInput, GAUSSIAN_BASE } from './parts.jsx'
import { SAMPLE_NH3_PLANAR } from './samples.js'

export default function ImaginaryFixer() {
  const [text, ui] = useLogInput({ label: 'the log of the frequency job', samples: [{ label: 'Example: planar ammonia', text: SAMPLE_NH3_PLANAR }] })
  const t = useDebounced(text, 300)
  const r = useMemo(() => (t.trim() ? parseGaussianLog(t) : null), [t])
  const [modeIx, setModeIx] = useState('0')
  const [amp, setAmp] = useState('0.15')
  const [dir, setDir] = useState('+')
  const [route, setRoute] = useState('')
  const imag = r?.imaginary || []
  const mode = imag[Math.min(parseInt(modeIx) || 0, Math.max(0, imag.length - 1))]
  const geom = r?.lastGeom
  const ok = mode && geom && mode.disp.length === geom.length
  const a = (dir === '-' ? -1 : 1) * Math.min(1, Math.max(0.01, Math.abs(parseFloat(amp) || 0.15)))
  const moved = ok ? displaceAlong(geom, mode.disp, a) : null
  const defRoute = r ? `#P ${routeLevel(r.route).join(' ')} ${r.isTS ? 'Opt=(TS,CalcFC,NoEigenTest)' : 'Opt=(CalcFC,Tight)'} Freq` : ''
  const name = geom ? hill(countsOf(geom)) : 'molecule'
  const movers = ok ? mode.disp.map((d, i) => ({ i: i + 1, el: geom[i].el, len: Math.hypot(...d) })).sort((x, y) => y.len - x.len).slice(0, 5) : []
  const small = mode && Math.abs(mode.freq) < 50
  return (
    <>
      <Panel title="Your frequency log">{ui}</Panel>
      {r && !r.isGaussian && <Notice tone="warning">This does not look like a Gaussian log. Paste the .log of a job with Freq.</Notice>}
      {r && r.isGaussian && !r.freqs.length && <Notice tone="warning">No frequencies in this log. Run a Freq job (or Opt Freq) and paste its log.</Notice>}
      {r && r.freqs.length > 0 && !imag.length && <Notice tone="success" title="No imaginary frequencies">All {r.freqs.length} frequencies are real: the structure is a minimum. Nothing to fix.</Notice>}
      {r && imag.length > 0 && (
        <>
          <Results items={[
            { label: 'Imaginary frequencies', value: String(imag.length), hint: imag.map((q) => `${Math.abs(q.freq).toFixed(1)}i cm⁻¹`).join(', ') },
            { label: 'What it means', value: r.isTS ? (imag.length === 1 ? 'A transition state' : 'Too many for a TS') : 'Not a minimum', hint: r.isTS ? 'A TS needs exactly one' : 'A minimum needs none' },
          ]} />
          {r.isTS && imag.length === 1 && <Notice tone="info">This is a transition-state job with exactly one imaginary frequency, which is what you want. Displace along it only to start an IRC by hand or to find the minima on each side.</Notice>}
          {small && <Notice tone="info" title="A small imaginary frequency">Below about 50i cm⁻¹ it is often numerical noise (a methyl rotation, a flat surface). Before displacing, try re-optimising with Opt=Tight and a finer grid (Int=SuperFineGrid), using the same method for Opt and Freq.</Notice>}
          <Panel title="Displace the structure">
            <div className="qt-row">
              {imag.length > 1 && <Select label="Mode" value={modeIx} onValueChange={setModeIx} options={imag.map((q, i) => ({ value: String(i), label: `${Math.abs(q.freq).toFixed(1)}i cm⁻¹` }))} />}
              <Num label="Largest atom displacement (Å)" value={amp} onChange={setAmp} min="0.01" step="0.05" hint="0.1–0.3 Å is usual" />
              <div><SegmentedToggle label="Direction" options={[{ value: '+', label: 'Along +' }, { value: '-', label: 'Along −' }]} value={dir} onChange={setDir} /></div>
            </div>
            {!ok && <Notice tone="warning">The normal-mode displacements do not match the geometry in this log (different atom counts). Paste the complete log of the frequency job.</Notice>}
            {ok && (
              <Table label="Atoms that move most">
                <thead><tr><th>Atom</th><th>Relative motion</th></tr></thead>
                <tbody>{movers.map((x) => <tr key={x.i}><td>{x.el}{x.i}</td><td>{(x.len / movers[0].len).toFixed(2)}</td></tr>)}</tbody>
              </Table>
            )}
          </Panel>
          {moved && (
            <>
              <Panel title="Route for the new optimisation">
                <TextField label="Route line" value={route || defRoute} onChange={(e) => setRoute(e.target.value)} spellCheck={false} inputClassName="qt-mono" hint="Method, basis and solvent from your log; CalcFC computes the force constants at the start." />
              </Panel>
              <CodeOut title="New Gaussian input (displaced geometry)" text={writeGjf({ chk: `${name}_displaced.chk`, mem: r.link0.mem || '8GB', nproc: r.link0.nprocshared || 8, route: route || defRoute, title: `${name} displaced ${dir}${Math.abs(a)} A along ${Math.abs(mode.freq).toFixed(1)}i cm-1`, charge: r.charge ?? 0, mult: r.mult ?? 1, atoms: moved })} filename={`${name}_displaced.gjf`} note="If the imaginary frequency is still there after this run, try the other direction or a larger displacement." />
              <CodeOut title="Displaced geometry (XYZ)" text={toXYZ(moved, `${name} displaced along ${Math.abs(mode.freq).toFixed(1)}i cm-1`)} filename={`${name}_displaced.xyz`} />
              <p className="qt-hint">Gaussian prints normal modes in the standard orientation, so the displaced geometry is in that orientation too. To read the whole log, use the <a href={`${GAUSSIAN_BASE}/log-file-analyzer`}>log file analyzer</a>.</p>
            </>
          )}
        </>
      )}
    </>
  )
}
