import { useMemo, useState } from 'react'
import { Notice, Table } from '@/design-system'
import { Panel, Num, Results } from '../qe/parts.jsx'
import { counterpoise } from '../shared/descriptors.js'

const F = { dimer: 'Dimer AB, dimer basis', aGhost: 'A alone, dimer basis (B as ghost)', bGhost: 'B alone, dimer basis (A as ghost)', aOwn: 'A alone, its own basis', bOwn: 'B alone, its own basis', aOpt: 'A optimized on its own', bOpt: 'B optimized on its own' }

export default function Counterpoise() {
  const [v, setV] = useState({ dimer: '', aGhost: '', bGhost: '', aOwn: '', bOwn: '', aOpt: '', bOpt: '' })
  const set = (k) => (x) => setV((old) => ({ ...old, [k]: x }))

  const r = useMemo(() => {
    const num = (x) => (x === '' || x == null ? null : parseFloat(x))
    try {
      return counterpoise({
        dimer: num(v.dimer), aGhost: num(v.aGhost), bGhost: num(v.bGhost),
        aOwn: num(v.aOwn), bOwn: num(v.bOwn), aOpt: num(v.aOpt), bOpt: num(v.bOpt),
      })
    } catch (e) { return { error: e.message } }
  }, [v])

  const ready = r && !r.error
  const E = (h) => ({ hartree: h, kcal: h * 627.5094740631, kJ: h * 2625.4996394799 })
  const deform = ready && r.deformation != null ? E(r.deformation) : null
  // The engine subtracts the relaxed monomers when they are given, so `corrected` is then the
  // binding energy. The interaction energy at the dimer geometry is that minus the deformation.
  const interaction = ready ? E(r.corrected - (r.deformation || 0)) : null
  const uncorrected = ready ? E(r.raw - (r.deformation || 0)) : null
  const binding = ready && r.usedOptimisedMonomers ? E(r.corrected) : null
  const bsse = ready ? E(r.bsse) : null
  const bsseShare = ready && Math.abs(uncorrected.kcal) > 1e-6 ? Math.abs((bsse.kcal / uncorrected.kcal) * 100) : null

  return (
    <>
      <Panel title="The five energies you must have">
        <p className="qt-hint">All in Hartree, all at the <strong>same geometry</strong> — the dimer geometry. Every number comes from the same method and the same basis set.</p>
        <div className="qt-row is-tight">
          <Num label={F.dimer} value={v.dimer} onChange={set('dimer')} step="any" />
        </div>
        <div className="qt-row is-tight">
          <Num label={F.aGhost} value={v.aGhost} onChange={set('aGhost')} step="any" />
          <Num label={F.bGhost} value={v.bGhost} onChange={set('bGhost')} step="any" />
        </div>
        <div className="qt-row is-tight">
          <Num label={F.aOwn} value={v.aOwn} onChange={set('aOwn')} step="any" />
          <Num label={F.bOwn} value={v.bOwn} onChange={set('bOwn')} step="any" />
        </div>
      </Panel>

      <Panel title="Optional: relaxed monomers">
        <p className="qt-hint">Add these to split out the deformation energy — what it costs each molecule to bend into the shape it takes in the complex. Leave them empty if you have not optimized the monomers separately.</p>
        <div className="qt-row is-tight">
          <Num label={F.aOpt} value={v.aOpt} onChange={set('aOpt')} step="any" optional />
          <Num label={F.bOpt} value={v.bOpt} onChange={set('bOpt')} step="any" optional />
        </div>
      </Panel>

      {r?.error && <Notice tone="info">{r.error}</Notice>}

      {ready && (
        <>
          <Results items={[
            { label: 'Interaction energy, corrected', value: `${interaction.kcal.toFixed(2)} kcal/mol`, hint: `${interaction.kJ.toFixed(2)} kJ/mol — this is the number to report` },
            { label: 'Uncorrected', value: `${uncorrected.kcal.toFixed(2)} kcal/mol`, hint: 'too strong, by the amount below' },
            { label: 'BSSE', value: `${Math.abs(bsse.kcal).toFixed(2)} kcal/mol`, hint: bsseShare != null ? `${bsseShare.toFixed(0)}% of the raw interaction energy` : undefined },
          ]} />

          <Table label="Where the numbers come from">
            <thead><tr><th>Quantity</th><th>Hartree</th><th>kcal/mol</th><th>kJ/mol</th></tr></thead>
            <tbody>
              <tr><td>Uncorrected interaction energy</td><td>{uncorrected.hartree.toFixed(8)}</td><td>{uncorrected.kcal.toFixed(3)}</td><td>{uncorrected.kJ.toFixed(2)}</td></tr>
              <tr><td>BSSE (basis set superposition error)</td><td>{bsse.hartree.toFixed(8)}</td><td>{bsse.kcal.toFixed(3)}</td><td>{bsse.kJ.toFixed(2)}</td></tr>
              <tr><td><strong>Counterpoise-corrected interaction energy</strong></td><td><strong>{interaction.hartree.toFixed(8)}</strong></td><td><strong>{interaction.kcal.toFixed(3)}</strong></td><td><strong>{interaction.kJ.toFixed(2)}</strong></td></tr>
              {deform && <tr><td>Deformation energy of A and B</td><td>{deform.hartree.toFixed(8)}</td><td>{deform.kcal.toFixed(3)}</td><td>{deform.kJ.toFixed(2)}</td></tr>}
              {binding && <tr><td><strong>Binding energy (relaxed monomers to complex)</strong></td><td><strong>{binding.hartree.toFixed(8)}</strong></td><td><strong>{binding.kcal.toFixed(3)}</strong></td><td><strong>{binding.kJ.toFixed(2)}</strong></td></tr>}
            </tbody>
          </Table>

          {binding && (
            <Notice tone="info" title="Interaction or binding?">
              The interaction energy holds both molecules in the shape they have inside the complex. The binding energy starts from each molecule relaxed on its own, so it also pays the
              deformation cost of {deform.kcal.toFixed(2)} kcal/mol. Papers mean the interaction energy more often than not — say which one you are quoting.
            </Notice>
          )}

          {bsseShare != null && bsseShare > 30 && (
            <Notice tone="warning" title="That is a lot of BSSE">
              The correction is {bsseShare.toFixed(0)}% of the raw interaction energy, which almost always means the basis set is too small.
              A def2-TZVP or aug-cc-pVTZ basis brings it down to a few percent; with a small basis like 6-31G(d) the corrected number is still unreliable, however carefully you correct it.
            </Notice>
          )}
          {interaction.kcal > 0 && (
            <Notice tone="info">A positive interaction energy means the two pieces repel each other at this geometry. Check that the dimer energy really is the complex, and that every energy came from the same method.</Notice>
          )}
        </>
      )}

      <Notice tone="info" title="What counterpoise corrects">
        In the complex, each molecule can borrow the other&rsquo;s basis functions, so it is described slightly better there than on its own.
        That makes the complex look too stable. The counterpoise correction gives each molecule the full dimer basis when it is computed alone — the other molecule becomes &ldquo;ghost atoms&rdquo;:
        basis functions with no nucleus and no electrons. The fix always makes the interaction weaker, never stronger.
      </Notice>

      <Panel title="How to run the five jobs">
        <ul className="qt-steps">
          <li><strong>Gaussian</strong> does the whole thing in one go: add <code className="qt-inline-code">Counterpoise=2</code> to the route and put <code className="qt-inline-code">Fragment=1</code> or <code className="qt-inline-code">Fragment=2</code> on every atom. It prints the corrected energy and the BSSE itself; use this tool to check it or to work from separate jobs.</li>
          <li><strong>ORCA</strong>: run the dimer, then each monomer with the other&rsquo;s atoms written as <code className="qt-inline-code">El : x y z</code> (the colon makes a ghost atom), then each monomer on its own.</li>
          <li><strong>Psi4</strong>: <code className="qt-inline-code">energy(&apos;b3lyp&apos;, bsse_type=&apos;cp&apos;)</code> with a dimer whose fragments are separated by <code className="qt-inline-code">--</code>.</li>
          <li>Keep the geometry identical in all five jobs. If you re-optimize anything between them, the numbers no longer subtract cleanly.</li>
        </ul>
      </Panel>
    </>
  )
}
