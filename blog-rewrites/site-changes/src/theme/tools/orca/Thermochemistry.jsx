import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Select, Table } from '@/design-system'
import { Panel, Num, Results, useDebounced } from '../qe/parts.jsx'
import { useOutputInput } from './parts.jsx'
import { parseOrcaOutput } from './lib.js'
import { thermochemistry, standardStateCorrection, SYMMETRY_NUMBERS, ATM_PA } from '../shared/thermo.js'
import { SAMPLE_OPTFREQ } from './samples.js'

const TREATMENTS = [
  { value: 'rrho', label: 'RRHO (what ORCA prints)' },
  { value: 'qrrho', label: "Quasi-RRHO (Grimme)" },
  { value: 'truhlar', label: 'Raised frequencies (Truhlar)' },
]

export default function OrcaThermochemistry() {
  const [text, ui] = useOutputInput({ sample: SAMPLE_OPTFREQ, sampleLabel: 'Load an example (water)' })
  const [T, setT] = useState('298.15')
  const [P, setP] = useState('1')
  const [sigma, setSigma] = useState('')
  const [scale, setScale] = useState('1')
  const [treatment, setTreatment] = useState('rrho')
  const [cutoff, setCutoff] = useState('100')
  const [std, setStd] = useState(false)
  const t = useDebounced(text, 300)

  const r = useMemo(() => (t.trim() ? parseOrcaOutput(t) : null), [t])
  const freqs = (r?.freqs || []).map((f) => f.cm).filter((x) => x !== 0)
  const atoms = r?.geometry || null
  const temp = parseFloat(T) || 298.15
  const press = (parseFloat(P) || 1) * ATM_PA
  const sig = Math.max(1, parseInt(sigma, 10) || 1)

  const result = useMemo(() => {
    if (!atoms || !freqs.length) return null
    try {
      return thermochemistry({
        atoms, freqs, T: temp, pressure: press, sigma: sig, mult: r.mult || 1,
        scale: parseFloat(scale) || 1, treatment, cutoff: parseFloat(cutoff) || 100, energy: r.energy ?? null,
      })
    } catch (e) { return { error: e.message } }
  }, [atoms, t, temp, press, sig, scale, treatment, cutoff, r])

  const printed = r?.thermo
  const diff = result && !result.error && printed?.G != null && result.G != null ? (result.G - printed.G) * 627.5094740631 : null
  const stdCorr = std ? standardStateCorrection(temp) : 0

  return (
    <>
      <Panel title="Your ORCA frequency output">
        {ui}
        <p className="qt-hint">Needs an ORCA job with <code className="qt-inline-code">! Freq</code> (or NumFreq). The geometry, frequencies, charge, multiplicity and final energy are all read from the file.</p>
      </Panel>

      {t.trim() && r && !r.isOrca && <Notice tone="warning">This does not look like an ORCA output file.</Notice>}
      {r?.isOrca && !freqs.length && <Notice tone="warning">No vibrational frequencies in this output. Add <code className="qt-inline-code">Freq</code> to the ! line and run it again.</Notice>}
      {r?.isOrca && freqs.length > 0 && !atoms && <Notice tone="warning">No geometry found, so the rotational and translational parts cannot be computed.</Notice>}

      {atoms && freqs.length > 0 && (
        <>
          <Panel title="Conditions">
            <div className="qt-row is-tight">
              <Num label="Temperature (K)" value={T} onChange={setT} min="1" />
              <Num label="Pressure (atm)" value={P} onChange={setP} min="0.000001" step="0.1" />
              <Num label="Symmetry number σ" value={sigma} onChange={setSigma} min="1" step="1" optional hint="1 if you leave it blank" />
              <Num label="Frequency scale factor" value={scale} onChange={setScale} min="0.5" step="0.001" />
            </div>
            <div><SegmentedToggle label="Low frequencies" options={TREATMENTS} value={treatment} onChange={setTreatment} /></div>
            {treatment !== 'rrho' && <div className="qt-row is-tight"><Num label="Cutoff (cm⁻¹)" value={cutoff} onChange={setCutoff} min="1" hint="100 cm⁻¹ is the usual choice" /></div>}
            <div><SegmentedToggle label="Standard state" options={[{ value: 'gas', label: '1 atm (gas)' }, { value: 'sol', label: '1 mol/L (solution)' }]} value={std ? 'sol' : 'gas'} onChange={(v) => setStd(v === 'sol')} /></div>
          </Panel>

          {result?.error && <Notice tone="danger">{result.error}</Notice>}
          {result && !result.error && (
            <>
              <Results items={[
                result.G != null && { label: 'G (recomputed)', value: `${(result.G + stdCorr / 627.5094740631).toFixed(8)} Eh`, hint: `at ${temp} K${std ? ', 1 mol/L' : ''}` },
                { label: 'Thermal correction to G', value: `${result.gibbsCorrection.hartree.toFixed(6)} Eh`, hint: `${result.gibbsCorrection.kcal.toFixed(2)} kcal/mol` },
                { label: 'Total entropy S', value: `${result.entropy.total.cal.toFixed(3)} cal/(mol·K)`, hint: `${result.entropy.total.J.toFixed(2)} J/(mol·K)` },
              ]} />

              {result.imaginary.length > 0 && <Notice tone="warning" title="Imaginary frequencies left out">{result.imaginary.map((f) => `${Math.abs(f).toFixed(1)}i`).join(', ')} cm⁻¹. A minimum must have none and a transition state exactly one. Any thermochemistry from a structure with extra imaginary modes is not meaningful.</Notice>}
              {result.expectedModes != null && result.nFreqs !== result.expectedModes && result.imaginary.length === 0 && (
                <Notice tone="warning">Found {result.nFreqs} real modes but expected {result.expectedModes} for {atoms.length} atoms. Some may be missing from the output.</Notice>
              )}

              <Table label="What goes into G">
                <thead><tr><th>Contribution</th><th>Energy (kcal/mol)</th><th>Entropy (cal/mol·K)</th></tr></thead>
                <tbody>
                  <tr><td>Translation</td><td>{(1.5 * 0.0019872036 * temp).toFixed(3)}</td><td>{result.entropy.translational.cal.toFixed(3)}</td></tr>
                  <tr><td>Rotation</td><td>{result.atom ? '0.000' : (result.linear ? (0.0019872036 * temp).toFixed(3) : (1.5 * 0.0019872036 * temp).toFixed(3))}</td><td>{result.entropy.rotational.cal.toFixed(3)}</td></tr>
                  <tr><td>Vibration (zero point included)</td><td>{result.zpe.kcal.toFixed(3)} ZPE</td><td>{result.entropy.vibrational.cal.toFixed(3)}</td></tr>
                  <tr><td>Electronic (multiplicity {result.mult})</td><td>0.000</td><td>{result.entropy.electronic.cal.toFixed(3)}</td></tr>
                  <tr><td><strong>Total</strong></td><td><strong>{result.enthalpyCorrection.kcal.toFixed(3)} (to H)</strong></td><td><strong>{result.entropy.total.cal.toFixed(3)}</strong></td></tr>
                </tbody>
              </Table>

              {treatment === 'qrrho' && (
                <Notice tone="info" title="Quasi-RRHO applied">
                  Grimme&rsquo;s correction treats modes below {parseFloat(cutoff) || 100} cm⁻¹ as hindered rotations instead of harmonic oscillators, which stops the entropy blowing up as a frequency goes to zero.
                  It changed the vibrational entropy from {result.entropy.harmonicVibrational.cal.toFixed(2)} to {result.entropy.vibrational.cal.toFixed(2)} cal/(mol·K)
                  ({(((result.entropy.harmonicVibrational.J - result.entropy.vibrational.J) * temp) / 4184).toFixed(2)} kcal/mol in TΔS).
                </Notice>
              )}

              {printed?.G != null && (
                <>
                  <Table label="Against what ORCA printed">
                    <thead><tr><th>Quantity</th><th>ORCA</th><th>Recomputed</th><th>Difference (kcal/mol)</th></tr></thead>
                    <tbody>
                      {printed.zpe != null && <tr><td>Zero-point energy</td><td>{printed.zpe.toFixed(6)}</td><td>{result.zpe.hartree.toFixed(6)}</td><td>{((result.zpe.hartree - printed.zpe) * 627.5094740631).toFixed(3)}</td></tr>}
                      {printed.H != null && result.H != null && <tr><td>Enthalpy H</td><td>{printed.H.toFixed(6)}</td><td>{result.H.toFixed(6)}</td><td>{((result.H - printed.H) * 627.5094740631).toFixed(3)}</td></tr>}
                      {result.G != null && <tr><td>Gibbs free energy G</td><td>{printed.G.toFixed(6)}</td><td>{result.G.toFixed(6)}</td><td>{diff?.toFixed(3)}</td></tr>}
                    </tbody>
                  </Table>
                  {Math.abs(diff ?? 0) > 0.5 && treatment === 'rrho' && Math.abs(temp - (printed.T ?? 298.15)) < 0.01 && (
                    <Notice tone="warning" title="The two do not agree">
                      A difference this large at the same temperature almost always means the symmetry number: ORCA guesses σ from the point group, and this tool uses the σ you set
                      (currently {sig}). R·ln(σ) is {(0.0019872036 * temp * Math.log(sig)).toFixed(2)} kcal/mol at this temperature. Set σ to match your molecule and they should line up.
                    </Notice>
                  )}
                </>
              )}

              <Table label="Rotational symmetry numbers">
                <thead><tr><th>σ</th><th>When</th><th>Examples</th></tr></thead>
                <tbody>{SYMMETRY_NUMBERS.map((s) => <tr key={s.sigma} className={s.sigma === sig ? 'is-highlight' : undefined}><td>{s.sigma}</td><td>{s.when}</td><td className="qt-dim">{s.examples}</td></tr>)}</tbody>
              </Table>

              <p className="qt-hint">
                Ideal-gas rigid-rotor harmonic-oscillator thermochemistry, computed in your browser from the geometry and frequencies in your file.
                {std ? ` The 1 mol/L standard state adds RT·ln(24.46) = ${standardStateCorrection(temp).toFixed(2)} kcal/mol per molecule.` : ''}
                {' '}Changing the temperature here is exact in the sense that it uses the same frequencies: it does not re-optimise the geometry, which is what you want for a different temperature anyway.
              </p>
            </>
          )}
        </>
      )}
    </>
  )
}
