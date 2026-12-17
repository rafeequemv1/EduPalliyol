import { useMemo, useState } from 'react'
import { Button, Checkbox, Notice, Table } from '@/design-system'
import { Panel, Results, download } from '../qe/parts.jsx'
import { useMol, MolInput } from './parts.jsx'
import { kabsch, sameOrder, massOf } from '../shared/geom.js'
import { toXyz } from '../shared/convert.js'

export default function GeometryRmsd() {
  const A = useMol('water')
  const B = useMol('')
  const [massWeighted, setMassWeighted] = useState(false)

  const result = useMemo(() => {
    if (!A.mol || !B.mol) return null
    const a = A.mol.atoms, b = B.mol.atoms
    if (a.length !== b.length) return { error: `The two structures have different numbers of atoms (${a.length} and ${b.length}). RMSD needs the same atoms in the same order.` }
    if (!sameOrder(a, b)) return { error: 'The elements are not in the same order in the two files. RMSD compares atom 1 with atom 1, atom 2 with atom 2 and so on, so the two lists have to match. Reorder one of them first.' }
    try {
      const w = massWeighted ? a.map((x) => massOf(x.el)) : null
      return kabsch(a, b, w)
    } catch (e) { return { error: e.message } }
  }, [A.mol, B.mol, massWeighted])

  const ok = result && !result.error
  const atoms = A.mol?.atoms || []

  function saveAligned() {
    download('aligned.xyz', toXyz(result.aligned, 'Structure 2 rotated onto structure 1'), 'chemical/x-xyz')
  }
  function csv() {
    const rows = [['atom', 'element', 'deviation_A'], ...result.perAtom.map((x, i) => [i + 1, atoms[i].el, x.toFixed(5)])]
    download('rmsd-per-atom.csv', rows.map((r) => r.join(',')).join('\n'), 'text/csv')
  }

  const worst = ok ? [...result.perAtom.map((v, i) => ({ v, i }))].sort((p, q) => q.v - p.v).slice(0, 10) : []

  return (
    <>
      <div className="qt-row">
        <Panel title="Structure 1"><MolInput state={A} rows={7} label="First structure" /></Panel>
        <Panel title="Structure 2"><MolInput state={B} rows={7} label="Second structure" /></Panel>
      </div>

      <Panel title="How to compare them">
        <Checkbox label="Weight by atomic mass" checked={massWeighted} onChange={(e) => setMassWeighted(e.target.checked)}
          description="Mass weighting lets the heavy atoms decide the fit, which is what you want when the hydrogens are free to rotate." />
      </Panel>

      {result?.error && <Notice tone="danger">{result.error}</Notice>}
      {!A.mol && !B.mol && <Notice tone="info">Paste two structures above — an optimized geometry and a crystal structure, two conformers, the same molecule from two programs — and they are superimposed here.</Notice>}

      {ok && (
        <>
          <Results items={[
            { label: 'RMSD', value: `${result.rmsd.toFixed(4)} Å`, hint: massWeighted ? 'mass weighted' : 'every atom equal' },
            { label: 'Largest deviation', value: `${result.maxDeviation.toFixed(4)} Å`, hint: `atom ${result.worst + 1} (${atoms[result.worst]?.el})` },
            { label: 'Atoms compared', value: String(result.perAtom.length) },
          ]} />

          <Notice tone={result.rmsd < 0.1 ? 'success' : result.rmsd < 0.5 ? 'info' : 'warning'} title={
            result.rmsd < 0.1 ? 'The same structure' : result.rmsd < 0.5 ? 'Close, with real differences' : 'Two different structures'
          }>
            {result.rmsd < 0.1
              ? 'Below about 0.1 Å the two are the same geometry: the difference is the kind you get from a tighter convergence threshold or a different grid.'
              : result.rmsd < 0.5
                ? 'Somewhere between 0.1 and 0.5 Å usually means the heavy atoms agree and something flexible does not — a rotating methyl, a hydrogen bond pointing elsewhere, a slightly different ring pucker. Look at the per-atom table below to see which.'
                : 'Above about 0.5 Å these are different conformers, or something moved during the optimization. The per-atom list shows where; try mass weighting as well, in case it is only the hydrogens.'}
          </Notice>

          <Table label="The atoms that moved most">
            <thead><tr><th>Atom</th><th>Element</th><th>Deviation (Å)</th></tr></thead>
            <tbody>{worst.map((x) => (
              <tr key={x.i} className={x.v === result.maxDeviation ? 'is-highlight' : undefined}>
                <td>{x.i + 1}</td><td>{atoms[x.i]?.el}</td><td>{x.v.toFixed(4)}</td>
              </tr>))}
            </tbody>
          </Table>

          <div className="qt-actions">
            <Button variant="secondary" onClick={saveAligned}>Download structure 2, rotated onto structure 1 (XYZ)</Button>
            <Button variant="secondary" onClick={csv}>Download every atom&rsquo;s deviation (CSV)</Button>
          </div>

          <p className="qt-hint">
            The two structures are translated to their centres and then rotated into the best possible fit (the Kabsch algorithm), so position and orientation are removed and only the shape is left.
            Reflections are excluded, so an enantiomer stays different from its mirror image rather than fitting perfectly.
          </p>
        </>
      )}
    </>
  )
}
