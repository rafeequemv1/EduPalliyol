import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, SegmentedToggle, Table, TextField } from '@/design-system'
import { Panel, Num, Results, Chart, useStructureInput, StructureInput, readFile, useDebounced } from './parts.jsx'
import { parsePhonons, phononThermo, SAMPLE_PH } from './phonons.js'
import { fracToCart } from './lib.js'
import { thermochemistry } from '../shared/thermo.js'

const MODES = [
  { value: 'solid', label: 'Solid or surface (vibrations only)' },
  { value: 'molecule', label: 'Molecule in a box (full ideal gas)' },
]

export default function VibThermo() {
  const [text, setText] = useState('')
  const [fileError, setFileError] = useState('')
  const [mode, setMode] = useState('solid')
  const [T, setT] = useState('298.15')
  const [sigma, setSigma] = useState('1')
  const [mult, setMult] = useState('1')
  const struct = useStructureInput('')
  const t = useDebounced(text, 300)

  const parsed = useMemo(() => (t.trim() ? parsePhonons(t) : null), [t])
  const cm = (parsed?.freqs || []).map((f) => f.cm)
  const temp = parseFloat(T) || 298.15

  const solid = useMemo(() => (cm.length ? phononThermo(cm, temp) : null), [t, temp])

  const molecule = useMemo(() => {
    if (mode !== 'molecule' || !struct.structure || !cm.length) return null
    const atoms = struct.structure.atoms.map((a) => {
      const r = fracToCart(struct.structure.cell, a.frac)
      return { el: a.symbol, x: r[0], y: r[1], z: r[2] }
    })
    try {
      return thermochemistry({
        atoms, freqs: cm, T: temp, sigma: Math.max(1, parseInt(sigma, 10) || 1),
        mult: Math.max(1, parseInt(mult, 10) || 1), treatment: 'rrho',
      })
    } catch (e) { return { error: e.message } }
  }, [mode, struct.structure, t, temp, sigma, mult])

  const curve = useMemo(() => {
    if (!cm.length) return null
    const pts = []
    for (let x = 10; x <= 1000; x += 10) {
      const r = phononThermo(cm, x)
      pts.push({ x, f: r.free.kJ, s: r.entropy.J, cv: r.heatCapacity.J })
    }
    return [
      { name: 'F_vib (kJ/mol)', points: pts.map((p) => [p.x, p.f]) },
      { name: 'T·S (kJ/mol)', points: pts.map((p) => [p.x, (p.x * p.s) / 1000]) },
    ]
  }, [t])

  async function onFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 1e7) { setFileError('That file is over 10 MB. Paste the frequency block instead.'); return }
    setFileError(''); setText(await readFile(f))
  }

  const expected = parsed?.nAtoms ? parsed.nAtoms * 3 : null

  return (
    <>
      <Panel title="Your frequencies">
        <div className="qt-row">
          <FileInput label="Upload ph.x, dynmat.x or matdyn.x output" buttonLabel="Upload file" accept=".out,.txt,.log,.dyn" onChange={onFile} error={fileError} />
          <div className="qt-actions"><Button variant="secondary" onClick={() => setText(SAMPLE_PH)}>Load an example (water)</Button></div>
        </div>
        <TextField label="Or paste the output" multiline rows={9} spellCheck={false} inputClassName="qt-mono" value={text} onChange={(e) => setText(e.target.value)}
          placeholder={'freq (    1) =      47.332185 [THz] =    1578.846321 [cm-1]\n…\n\nA plain list of numbers in cm⁻¹ works too.'} />
        <p className="qt-hint">Anything that prints <code className="qt-inline-code">freq (n) = … [cm-1]</code> is read: ph.x, dynmat.x and matdyn.x all do. A plain list of numbers in cm⁻¹ also works, one per line.</p>
      </Panel>

      {t.trim() && !cm.length && <Notice tone="warning">No frequencies found. Paste the block that starts with <code className="qt-inline-code">freq (    1) =</code>, or a plain list of numbers in cm⁻¹.</Notice>}

      {cm.length > 0 && (
        <>
          <Panel title="What you are computing">
            <SegmentedToggle label="System" options={MODES} value={mode} onChange={setMode} />
            <div className="qt-row is-tight">
              <Num label="Temperature (K)" value={T} onChange={setT} min="0" />
              {mode === 'molecule' && <Num label="Symmetry number σ" value={sigma} onChange={setSigma} min="1" step="1" />}
              {mode === 'molecule' && <Num label="Spin multiplicity" value={mult} onChange={setMult} min="1" step="1" />}
            </div>
            {mode === 'molecule' && (
              <>
                <p className="qt-hint">A molecule in a box needs its geometry as well, so the rotations and translations can be worked out. Paste the relaxed structure below.</p>
                <StructureInput state={struct} label="Relaxed geometry (CIF, POSCAR, XYZ or pw.x input)" />
              </>
            )}
          </Panel>

          {parsed.qPoints > 1 && (
            <Notice tone="warning" title="More than one q point in this file">
              This output holds {parsed.qPoints} q points and every mode is being given the same weight. For a real phonon free energy, use matdyn.x to make a proper density of states on a dense mesh
              and weight by it; a Γ-only number is only a rough guide for a solid.
            </Notice>
          )}
          {expected && cm.length !== expected && parsed.qPoints === 1 && (
            <Notice tone="info">{cm.length} modes for {parsed.nAtoms} atoms. 3N would be {expected}.</Notice>
          )}
          {solid.imaginary.length > 0 && (
            <Notice tone="warning" title={`${solid.imaginary.length} imaginary ${solid.imaginary.length === 1 ? 'mode' : 'modes'} left out`}>
              {solid.imaginary.map((x) => `${Math.abs(x).toFixed(1)}i`).join(', ')} cm⁻¹.
              Up to about 10i cm⁻¹ at Γ these are the three acoustic modes and numerical noise, and leaving them out is right.
              Anything larger means the structure is not a minimum: relax it harder (tighter <code className="qt-inline-code">conv_thr</code> and <code className="qt-inline-code">forc_conv_thr</code>, a denser k mesh) before trusting any of these numbers.
            </Notice>
          )}

          {mode === 'solid' && (
            <>
              <Results items={[
                { label: 'Zero-point energy', value: `${solid.zpe.eV.toFixed(4)} eV`, hint: `${solid.zpe.kJ.toFixed(2)} kJ/mol per cell` },
                { label: `F_vib at ${temp} K`, value: `${solid.free.eV.toFixed(4)} eV`, hint: `${solid.free.kJ.toFixed(2)} kJ/mol — add this to your total energy` },
                { label: 'Vibrational entropy', value: `${solid.entropy.J.toFixed(2)} J/(mol·K)`, hint: `T·S = ${solid.TS.eV.toFixed(4)} eV` },
                { label: 'Heat capacity C_v', value: `${solid.heatCapacity.J.toFixed(2)} J/(mol·K)`, hint: `${(solid.heatCapacity.J / 8.314462618).toFixed(2)} × R` },
              ]} />

              <Table label="Per unit cell">
                <thead><tr><th>Quantity</th><th>eV</th><th>kJ/mol</th><th>Ry</th></tr></thead>
                <tbody>
                  <tr><td>Zero-point energy</td><td>{solid.zpe.eV.toFixed(5)}</td><td>{solid.zpe.kJ.toFixed(3)}</td><td>{(solid.zpe.eV / 13.605693122994).toFixed(6)}</td></tr>
                  <tr><td>Thermal vibrational energy</td><td>{solid.thermalEnergy.eV.toFixed(5)}</td><td>{solid.thermalEnergy.kJ.toFixed(3)}</td><td>{(solid.thermalEnergy.eV / 13.605693122994).toFixed(6)}</td></tr>
                  <tr><td>−T·S</td><td>{(-solid.TS.eV).toFixed(5)}</td><td>{(-solid.TS.kJ).toFixed(3)}</td><td>{(-solid.TS.eV / 13.605693122994).toFixed(6)}</td></tr>
                  <tr><td><strong>F_vib = ZPE + E_th − T·S</strong></td><td><strong>{solid.free.eV.toFixed(5)}</strong></td><td><strong>{solid.free.kJ.toFixed(3)}</strong></td><td><strong>{(solid.free.eV / 13.605693122994).toFixed(6)}</strong></td></tr>
                </tbody>
              </Table>

              <Notice tone="info" title="How to use F_vib">
                Your pw.x total energy is the static energy at 0 K with no zero-point motion. The vibrational free energy of the cell is F_vib, so the free energy at this temperature is
                E_total + F_vib. For a reaction or an adsorption energy, work out F_vib for every structure and take the same difference you take with the total energies.
                At 0 K this reduces to the zero-point energy, which is why ZPE corrections and F_vib are the same idea.
              </Notice>

              {curve && <Chart series={curve} xLabel="Temperature (K)" yLabel="kJ/mol per cell" title="How the vibrational free energy changes with temperature" filename="qe-fvib" />}
            </>
          )}

          {mode === 'molecule' && !struct.structure && <Notice tone="info">Paste the relaxed geometry above to get the full gas-phase numbers.</Notice>}
          {mode === 'molecule' && molecule?.error && <Notice tone="danger">{molecule.error}</Notice>}
          {mode === 'molecule' && molecule && !molecule.error && (
            <>
              <Results items={[
                { label: 'Zero-point energy', value: `${(molecule.zpe.hartree * 27.211386245988).toFixed(4)} eV`, hint: `${molecule.zpe.kcal.toFixed(2)} kcal/mol` },
                { label: 'Thermal correction to G', value: `${(molecule.gibbsCorrection.hartree * 27.211386245988).toFixed(4)} eV`, hint: `${molecule.gibbsCorrection.kcal.toFixed(2)} kcal/mol — add to your pw.x energy` },
                { label: 'Total entropy', value: `${molecule.entropy.total.J.toFixed(2)} J/(mol·K)`, hint: `${molecule.entropy.total.cal.toFixed(2)} cal/(mol·K)` },
              ]} />
              <Table label="Where the entropy comes from">
                <thead><tr><th>Contribution</th><th>J/(mol·K)</th><th>cal/(mol·K)</th></tr></thead>
                <tbody>
                  <tr><td>Translation</td><td>{molecule.entropy.translational.J.toFixed(2)}</td><td>{molecule.entropy.translational.cal.toFixed(2)}</td></tr>
                  <tr><td>Rotation ({molecule.linear ? 'linear' : 'non-linear'}, σ = {molecule.sigma})</td><td>{molecule.entropy.rotational.J.toFixed(2)}</td><td>{molecule.entropy.rotational.cal.toFixed(2)}</td></tr>
                  <tr><td>Vibration</td><td>{molecule.entropy.vibrational.J.toFixed(2)}</td><td>{molecule.entropy.vibrational.cal.toFixed(2)}</td></tr>
                  <tr><td>Electronic</td><td>{molecule.entropy.electronic.J.toFixed(2)}</td><td>{molecule.entropy.electronic.cal.toFixed(2)}</td></tr>
                  <tr><td><strong>Total</strong></td><td><strong>{molecule.entropy.total.J.toFixed(2)}</strong></td><td><strong>{molecule.entropy.total.cal.toFixed(2)}</strong></td></tr>
                </tbody>
              </Table>
              <Notice tone="info">
                Translational entropy depends on the pressure, and here it is the ideal gas at 1 atm — not the box you ran the calculation in.
                That is what you want when you compare with experiment or with a Gaussian or ORCA number, but it is not something a periodic code can give you from the box itself.
              </Notice>
            </>
          )}

          <Table label="Every mode">
            <thead><tr><th>#</th><th>cm⁻¹</th><th>THz</th><th>meV</th><th>Θ_vib (K)</th></tr></thead>
            <tbody>{parsed.freqs.map((f, i) => (
              <tr key={i} className={f.cm < 0 ? 'is-highlight' : undefined}>
                <td>{f.mode}</td><td>{f.cm < 0 ? `${Math.abs(f.cm).toFixed(2)}i` : f.cm.toFixed(2)}</td>
                <td>{f.thz.toFixed(3)}</td><td>{(f.cm * 0.12398419).toFixed(2)}</td><td>{f.cm > 0 ? (f.cm * 1.438777).toFixed(0) : '—'}</td>
              </tr>))}
            </tbody>
          </Table>
        </>
      )}
    </>
  )
}
