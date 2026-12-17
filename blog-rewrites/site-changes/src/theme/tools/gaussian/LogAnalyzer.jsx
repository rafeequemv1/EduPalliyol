import { useMemo } from 'react'
import { Button, Notice, Table } from '@/design-system'
import { Panel, Results, Chart, CodeOut, useDebounced } from '../qe/parts.jsx'
import { kcal, fmtE } from '../orca/parts.jsx'
import { toXYZ, countsOf, hill, irCurve, uvCurve, HARTREE_EV } from '../orca/lib.js'
import { parseGaussianLog } from './lib.js'
import { LINKS } from './errors.js'
import { useLogInput, time, GAUSSIAN_BASE } from './parts.jsx'
import { SAMPLE_WATER, SAMPLE_NH3_PLANAR } from './samples.js'

const STATUS = { normal: 'Normal termination', error: 'Error termination', unfinished: 'Not finished' }

export default function LogAnalyzer() {
  const [text, ui] = useLogInput({ samples: [{ label: 'Example: water Opt Freq', text: SAMPLE_WATER }, { label: 'Example: imaginary frequency', text: SAMPLE_NH3_PLANAR }] })
  const t = useDebounced(text, 300)
  const r = useMemo(() => (t.trim() ? parseGaussianLog(t) : null), [t])
  const th = r?.thermo
  const opt = r?.opt
  const ir = r ? r.freqs.filter((f) => f.freq > 0 && f.ir != null) : []
  const irPts = useMemo(() => (ir.length ? irCurve(ir.map((f) => ({ freq: f.freq, int: f.ir })), { fwhm: 20, from: 400, to: 4000, step: 2 }) : []), [r])
  const irMax = Math.max(1e-12, ...irPts.map((p) => p[1]))
  const uvPts = useMemo(() => (r?.excited.length ? uvCurve(r.excited, { sigmaEV: 0.4, fromNm: 150, toNm: Math.max(400, Math.ceil(Math.max(...r.excited.map((s) => s.nm)) / 50) * 50 + 100), step: 1 }) : []), [r])
  const name = r?.lastGeom ? hill(countsOf(r.lastGeom)) : 'molecule'
  return (
    <>
      <Panel title="Your Gaussian log">{ui}</Panel>
      {r && !r.isGaussian && <Notice tone="warning">This does not look like a Gaussian output. Paste the .log (or .out) file, not the .gjf input.</Notice>}
      {r && r.isGaussian && (
        <>
          {r.status === 'error' && (
            <Notice tone="danger" title={`Error termination in link l${r.errorLink}`} action={<Button size="sm" variant="secondary" href={`${GAUSSIAN_BASE}/error-termination-explainer`}>How to fix it</Button>}>
              {LINKS[r.errorLink] ? `l${r.errorLink} ${LINKS[r.errorLink].does} ` : ''}{r.errors.filter((e) => e.level === 'error')[0]?.title ? `Cause found: ${r.errors.filter((e) => e.level === 'error')[0].title}.` : ''}
            </Notice>
          )}
          {r.status === 'unfinished' && <Notice tone="warning" title="No “Normal termination”">The job is still running, or was stopped (often by the scheduler's time or memory limit). {r.jobs > 1 ? `${r.normal} of ${r.jobs} linked jobs finished.` : ''}</Notice>}
          {r.imaginary.length > 0 && (
            <Notice tone={r.isTS && r.imaginary.length === 1 ? 'info' : 'warning'} title={`${r.imaginary.length} imaginary frequenc${r.imaginary.length > 1 ? 'ies' : 'y'}: ${r.imaginary.map((q) => `${Math.abs(q.freq).toFixed(1)}i`).join(', ')} cm⁻¹`} action={r.isTS && r.imaginary.length === 1 ? undefined : <Button size="sm" variant="secondary" href={`${GAUSSIAN_BASE}/imaginary-frequency-fixer`}>Fix it</Button>}>
              {r.isTS ? (r.imaginary.length === 1 ? 'One imaginary frequency: right for a transition state. Check that it moves the atoms along the reaction.' : 'A transition state needs exactly one.') : 'A minimum should have none: the structure is a saddle point.'}
            </Notice>
          )}
          <Results items={[
            { label: 'Status', value: STATUS[r.status], hint: `${r.version || 'Gaussian'}${r.jobs > 1 ? ` · ${r.jobs} linked jobs` : ''}` },
            { label: `Final SCF energy${r.method ? ` (${r.method})` : ''}`, value: r.energy != null ? `${fmtE(r.energy)} Eh` : '–', hint: r.energy != null ? `${(r.energy * HARTREE_EV).toFixed(4)} eV` : undefined },
            r.post.length > 0 && { label: r.post[r.post.length - 1].label + ' energy', value: `${fmtE(r.post[r.post.length - 1].e)} Eh` },
            { label: 'Charge / multiplicity', value: r.charge != null ? `${r.charge} / ${r.mult}` : '–' },
            r.frontier && { label: 'HOMO–LUMO gap', value: `${r.frontier.gap.toFixed(3)} eV`, hint: `HOMO ${r.frontier.homo.toFixed(3)} eV, LUMO ${r.frontier.lumo.toFixed(3)} eV${r.frontier.open ? ' (α and β)' : ''}` },
            r.dipole != null && { label: 'Dipole moment', value: `${r.dipole.toFixed(4)} D` },
            (r.cpu > 0 || r.elapsed > 0) && { label: 'Time', value: time(r.elapsed || r.cpu), hint: r.elapsed ? `wall clock · CPU ${time(r.cpu)}` : 'CPU time' },
          ]} />
          {r.routes.length > 0 && <p className="qt-summary"><b>Route:</b> {r.routes.map((x, i) => <code key={i} className="qt-inline-code">{x}</code>)}</p>}
          {r.errors.filter((e) => e.level === 'error').length > 0 && (
            <Panel title="Messages found">
              <ul className="qt-why">{r.errors.filter((e) => e.level === 'error').map((e) => <li key={e.id}><b>{e.title}.</b> <code className="qt-inline-code">{e.line}</code> {e.fix[0]}</li>)}</ul>
            </Panel>
          )}

          {opt && (
            <Panel title={`Optimisation: ${opt.converged ? 'converged' : opt.failed ? 'stopped without converging' : 'not converged yet'} after ${opt.steps} step${opt.steps === 1 ? '' : 's'}`}>
              {opt.convs.filter((c) => c.e != null).length > 1 && <Chart title="Energy during the optimisation" filename="gaussian-optimisation-energy" xLabel="Step" yLabel="E − E(last) (kcal/mol)" series={[{ label: 'Energy', points: opt.convs.filter((c) => c.e != null).map((c, i, a) => [i + 1, kcal(c.e - a[a.length - 1].e)]), dots: true }]} height={280} legend={false} />}
              {opt.convs.length > 1 && <Chart title="Convergence criteria" filename="gaussian-optimisation-convergence" xLabel="Step" yLabel="log₁₀(value / threshold): met below 0" series={['Maximum Force', 'RMS Force', 'Maximum Displacement', 'RMS Displacement'].map((k) => ({ label: k, points: opt.convs.map((c, i) => { const row = c.rows.find((x) => x.item === k); return row && isFinite(row.value) ? [i + 1, Math.log10(Math.max(row.value, 1e-9) / row.tol)] : null }).filter(Boolean), dots: true }))} hlines={[{ at: 0, label: 'threshold' }]} height={300} />}
              {opt.last.length > 0 && (
                <Table label="Last convergence check">
                  <thead><tr><th>Criterion</th><th>Value</th><th>Threshold</th><th>Met</th></tr></thead>
                  <tbody>{opt.last.map((c) => <tr key={c.item}><td>{c.item}</td><td>{isFinite(c.value) ? c.value.toFixed(6) : '******'}</td><td>{c.tol.toFixed(6)}</td><td>{c.ok ? 'Yes' : 'No'}</td></tr>)}</tbody>
                </Table>
              )}
              {opt.converged && opt.last.some((c) => !c.ok) && <p className="qt-hint">Gaussian also accepts convergence when the forces are 100 times below the threshold, even if the displacements are not: that is normal.</p>}
              {!opt.converged && <p className="qt-hint">Restart from the last geometry: the <a href={`${GAUSSIAN_BASE}/structure-converter`}>structure converter</a> takes it from this log. Add Opt=CalcFC if the energy goes up and down.</p>}
            </Panel>
          )}

          {th && (
            <Panel title={`Thermochemistry at ${th.T} K and ${th.P} atm`}>
              <Table label="Thermochemistry">
                <thead><tr><th>Quantity</th><th>Eh</th><th>kcal/mol</th></tr></thead>
                <tbody>
                  {[['Electronic energy E(el)', th.Eel], ['Zero-point correction', th.zpe, true], ['E + ZPE', th.EZPE], ['Enthalpy H', th.H], ['Gibbs free energy G', th.G], ['Thermal correction to G', th.gCorr, true]].filter((x) => x[1] != null).map(([k, v, corr]) => <tr key={k}><td>{k}</td><td>{v.toFixed(6)}</td><td>{corr ? kcal(v).toFixed(2) : '–'}</td></tr>)}
                  {th.S != null && <tr><td>Entropy S</td><td>–</td><td>{th.S.toFixed(3)} cal/(mol·K)</td></tr>}
                </tbody>
              </Table>
              <p className="qt-hint">G is for an ideal gas at 1 atm. For reactions in solution, convert to 1 mol/L and combine species in the <a href={`${GAUSSIAN_BASE}/thermochemistry-calculator`}>thermochemistry calculator</a>.</p>
            </Panel>
          )}

          {r.freqs.length > 0 && (
            <Panel title={`Frequencies: ${r.freqs.length} modes`}>
              {irPts.length > 0 && <Chart title="IR spectrum" filename="gaussian-ir" xLabel="Wavenumber (cm⁻¹)" yLabel="Absorbance (normalized)" series={[{ label: 'IR', points: irPts.map(([x, y]) => [x, y / irMax]) }]} xRange={[400, 4000]} reverseX yRange={[0, 1.05]} legend={false} height={300} />}
              <Table label="Frequencies">
                <thead><tr><th>Mode</th><th>Frequency (cm⁻¹)</th><th>IR intensity (km/mol)</th><th>Reduced mass (amu)</th></tr></thead>
                <tbody>{r.freqs.slice(0, 60).map((f, i) => <tr key={i}><td>{i + 1}</td><td>{f.freq < 0 ? `${Math.abs(f.freq).toFixed(2)}i` : f.freq.toFixed(2)}</td><td>{f.ir != null ? f.ir.toFixed(2) : '–'}</td><td>{f.red != null ? f.red.toFixed(3) : '–'}</td></tr>)}</tbody>
              </Table>
              {r.freqs.length > 60 && <p className="qt-hint">The first 60 of {r.freqs.length} modes. Unscaled harmonic frequencies, Lorentzian bands 20 cm⁻¹ wide.</p>}
            </Panel>
          )}

          {r.excited.length > 0 && (
            <Panel title={`Excited states (TD-DFT): ${r.excited.length}`}>
              {uvPts.some((p) => p[1] > 0) && <Chart title="UV-Vis spectrum" filename="gaussian-uv-vis" xLabel="Wavelength (nm)" yLabel="ε (L mol⁻¹ cm⁻¹)" series={[{ label: 'UV-Vis', points: uvPts }]} legend={false} height={300} />}
              <Table label="Excited states">
                <thead><tr><th>State</th><th>Energy (eV)</th><th>λ (nm)</th><th>f</th></tr></thead>
                <tbody>{r.excited.map((s) => <tr key={s.n}><td>{s.label}</td><td>{s.ev.toFixed(4)}</td><td>{s.nm.toFixed(2)}</td><td>{s.f.toFixed(4)}</td></tr>)}</tbody>
              </Table>
              <p className="qt-hint">Gaussian bands 0.4 eV wide (half-width at 1/e).</p>
            </Panel>
          )}

          {r.nmr.length > 0 && (
            <Panel title="NMR isotropic shielding (ppm)">
              <Table label="NMR shielding">
                <thead><tr><th>Atom</th><th>Isotropic σ</th><th>Anisotropy</th></tr></thead>
                <tbody>{r.nmr.map((n) => <tr key={n.atom}><td>{n.el}{n.atom}</td><td>{n.iso.toFixed(4)}</td><td>{n.aniso.toFixed(4)}</td></tr>)}</tbody>
              </Table>
              <p className="qt-hint">Chemical shift δ = σ(reference) − σ(atom), with the reference (TMS for ¹H and ¹³C) computed at the same level.</p>
            </Panel>
          )}

          {r.lastGeom && <CodeOut title={`${opt?.converged ? 'Optimised' : 'Last'} geometry (XYZ)`} text={toXYZ(r.lastGeom, `${name}  ${r.energy != null ? 'E = ' + r.energy.toFixed(8) + ' Eh' : ''}`)} filename={`${name}.xyz`} note={<>For a new Gaussian or ORCA input from this geometry, paste the log in the <a href={`${GAUSSIAN_BASE}/structure-converter`}>structure converter</a>.</>} />}
        </>
      )}
    </>
  )
}
