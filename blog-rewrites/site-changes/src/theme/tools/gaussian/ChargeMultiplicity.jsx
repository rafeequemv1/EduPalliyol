import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Table, TextField } from '@/design-system'
import { Panel, Results, Num } from '../qe/parts.jsx'
import { MOLECULE_LABEL, useGMolecule } from './parts.jsx'
import { parseFormula, countsOf, hill, electronsOf, massOfCounts, allowedMultiplicities, MULT_NAMES, isTM } from '../orca/lib.js'
import { MoleculeInput } from '../orca/parts.jsx'

export default function ChargeMultiplicity() {
  const [mode, setMode] = useState('formula')
  const [formula, setFormula] = useState('[Fe(H2O)6]2+')
  const [charge, setCharge] = useState('')
  const m = useGMolecule('o2')
  const r = useMemo(() => {
    try {
      const f = mode === 'formula' ? parseFormula(formula) : m.mol ? { counts: countsOf(m.mol.atoms), charge: m.mol.charge ?? 0 } : null
      if (!f) return { error: m.error }
      const q = charge.trim() === '' ? f.charge : parseInt(charge, 10) || 0
      const ne = electronsOf(f.counts, q)
      if (ne < 0) return { error: 'The charge takes away more electrons than the molecule has.' }
      return { counts: f.counts, q, defaultQ: f.charge, ne, mults: allowedMultiplicities(ne, 9), tm: Object.keys(f.counts).some(isTM), mass: massOfCounts(f.counts) }
    } catch (e) { return { error: e.message } }
  }, [mode, formula, charge, m.mol, m.error])
  return (
    <>
      <Panel title="Your molecule">
        <div><SegmentedToggle label="Enter" options={[{ value: 'formula', label: 'A formula' }, { value: 'structure', label: 'A structure' }]} value={mode} onChange={setMode} /></div>
        {mode === 'formula'
          ? <TextField label="Formula" hint="Examples: C6H6, CH3COO-, [Cu(NH3)4]2+, SO4 2-, Fe(CO)5, CuSO4·5H2O" value={formula} onChange={(e) => setFormula(e.target.value)} spellCheck={false} />
          : <MoleculeInput state={m} label={MOLECULE_LABEL} />}
        <Num label="Charge" value={charge} onChange={setCharge} step="1" optional hint={r.defaultQ != null ? `Leave blank to use ${r.defaultQ} (from the ${mode === 'formula' ? 'formula' : 'input'})` : undefined} />
      </Panel>
      {r.error && <Notice tone="danger">{r.error}</Notice>}
      {r.ne != null && (
        <>
          <Results items={[
            { label: 'Formula', value: hill(r.counts), hint: `${r.mass.toFixed(3)} g/mol` },
            { label: 'Electrons', value: String(r.ne), hint: `${r.ne % 2 === 0 ? 'Even' : 'Odd'}, at charge ${r.q > 0 ? '+' + r.q : r.q}` },
            { label: 'Lowest multiplicity', value: `${r.mults[0]} (${MULT_NAMES[r.mults[0]]})`, hint: r.ne % 2 === 0 ? 'A closed shell is possible' : 'A radical: at least one unpaired electron' },
          ]} />
          <Table label="Possible spin states">
            <thead><tr><th>Multiplicity (2S+1)</th><th>Name</th><th>Unpaired electrons</th><th>Total spin S</th><th>The line in your .gjf</th></tr></thead>
            <tbody>{r.mults.map((x) => (
              <tr key={x}>
                <td>{x}</td><td>{MULT_NAMES[x] || '–'}</td><td>{x - 1}</td><td>{(x - 1) / 2}</td>
                <td><code className="qt-inline-code">{r.q} {x}</code>{x > 1 ? ' — use a U method (UB3LYP…)' : ''}</td>
              </tr>
            ))}</tbody>
          </Table>
          <Notice tone="info" title="Where this goes in the input">The charge and multiplicity are the line straight after the blank line below your title, before the atoms. Gaussian stops with <code className="qt-inline-code">The combination of multiplicity N and M electrons is impossible</code> when they do not match.</Notice>
          {r.tm && <Notice tone="info" title="Transition metal">The lowest multiplicity is often not the ground state. For an Fe²⁺ d⁶ complex, compute the singlet, triplet and quintet and compare: weak-field ligands (water) usually give high spin, strong-field ones (CN⁻, CO) low spin.</Notice>}
          {r.ne % 2 === 1 && <Notice tone="info">An odd number of electrons is always a radical, so use an unrestricted method and consider adding <code className="qt-inline-code">Guess=Mix</code> with <code className="qt-inline-code">Stable=Opt</code> to check the wavefunction is stable.</Notice>}
        </>
      )}
    </>
  )
}
