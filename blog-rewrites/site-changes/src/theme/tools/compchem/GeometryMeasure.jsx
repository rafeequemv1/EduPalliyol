import { useMemo, useState } from 'react'
import { Button, Notice, Select, Table } from '@/design-system'
import { Panel, Num, Results, download } from '../qe/parts.jsx'
import { useMol, MolInput } from './parts.jsx'
import { bonds, distance, angle, dihedral, inertia, totalMass, covalent } from '../shared/geom.js'

const name = (atoms, i) => `${atoms[i].el}${i + 1}`

export default function GeometryMeasure() {
  const mol = useMol('ethanol')
  const [tol, setTol] = useState('1.2')
  const [a, setA] = useState('0')
  const [b, setB] = useState('1')
  const [c, setC] = useState('2')
  const [d, setD] = useState('3')

  const atoms = mol.mol?.atoms || null
  const tolerance = parseFloat(tol) || 1.2

  const bondList = useMemo(() => (atoms ? bonds(atoms, tolerance) : []), [atoms, tolerance])

  const angleList = useMemo(() => {
    if (!atoms) return []
    const by = new Map()
    const add = (x, y) => { if (!by.has(x)) by.set(x, []); by.get(x).push(y) }
    bondList.forEach(([i, j]) => { add(i, j); add(j, i) })
    const out = []
    for (const [centre, nb] of by) {
      for (let x = 0; x < nb.length; x++) {
        for (let y = x + 1; y < nb.length; y++) out.push({ i: nb[x], j: centre, k: nb[y], value: angle(atoms[nb[x]], atoms[centre], atoms[nb[y]]) })
      }
    }
    return out.sort((p, q) => p.j - q.j || p.i - q.i)
  }, [atoms, bondList])

  const picked = useMemo(() => {
    if (!atoms) return null
    const idx = [a, b, c, d].map((x) => parseInt(x, 10))
    const ok = (n) => Number.isInteger(n) && n >= 0 && n < atoms.length
    return {
      distance: ok(idx[0]) && ok(idx[1]) && idx[0] !== idx[1] ? distance(atoms[idx[0]], atoms[idx[1]]) : null,
      angle: ok(idx[0]) && ok(idx[1]) && ok(idx[2]) && new Set(idx.slice(0, 3)).size === 3 ? angle(atoms[idx[0]], atoms[idx[1]], atoms[idx[2]]) : null,
      dihedral: idx.every(ok) && new Set(idx).size === 4 ? dihedral(atoms[idx[0]], atoms[idx[1]], atoms[idx[2]], atoms[idx[3]]) : null,
    }
  }, [atoms, a, b, c, d])

  const geom = useMemo(() => (atoms && atoms.length > 1 ? inertia(atoms) : null), [atoms])
  const options = atoms ? atoms.map((x, i) => ({ value: String(i), label: name(atoms, i) })) : []

  function csv() {
    const rows = [['type', 'atoms', 'value', 'unit']]
    bondList.forEach(([i, j, r]) => rows.push(['bond', `${name(atoms, i)}-${name(atoms, j)}`, r.toFixed(4), 'A']))
    angleList.forEach((an) => rows.push(['angle', `${name(atoms, an.i)}-${name(atoms, an.j)}-${name(atoms, an.k)}`, an.value.toFixed(3), 'deg']))
    download('geometry.csv', rows.map((r) => r.join(',')).join('\n'), 'text/csv')
  }

  return (
    <>
      <Panel title="Your structure">
        <MolInput state={mol} />
      </Panel>

      {atoms && atoms.length < 2 && <Notice tone="warning">A single atom has no bonds or angles to measure.</Notice>}

      {atoms && atoms.length > 1 && (
        <>
          <Panel title="Measure one thing">
            <div className="qt-row is-tight">
              <Select label="Atom 1" options={options} value={a} onValueChange={setA} />
              <Select label="Atom 2" options={options} value={b} onValueChange={setB} />
              <Select label="Atom 3" options={options} value={c} onValueChange={setC} />
              <Select label="Atom 4" options={options} value={d} onValueChange={setD} />
            </div>
            <Results items={[
              { label: 'Distance 1–2', value: picked.distance != null ? `${picked.distance.toFixed(4)} Å` : '—' },
              { label: 'Angle 1–2–3', value: picked.angle != null ? `${picked.angle.toFixed(2)}°` : '—' },
              { label: 'Dihedral 1–2–3–4', value: picked.dihedral != null ? `${picked.dihedral.toFixed(2)}°` : '—' },
            ]} />
            <p className="qt-hint">An angle needs three different atoms and a dihedral four. The numbering follows the order of the atoms in your file, which is the numbering Gaussian and ORCA use as well.</p>
          </Panel>

          {geom && (
            <Panel title="The molecule as a whole">
              <Results items={[
                { label: 'Mass', value: `${totalMass(atoms).toFixed(4)} amu` },
                { label: 'Shape', value: geom.linear ? 'Linear' : 'Non-linear', hint: geom.linear ? `3N−5 = ${3 * atoms.length - 5} vibrations` : `3N−6 = ${3 * atoms.length - 6} vibrations` },
                { label: 'Rotational constants', value: geom.cm.length ? geom.cm.map((x) => x.toFixed(4)).join(', ') : '—', hint: 'cm⁻¹' },
              ]} />
            </Panel>
          )}

          <Table label={`Bonds (${bondList.length})`}>
            <thead><tr><th>Atoms</th><th>Length (Å)</th><th>Covalent radii added up (Å)</th></tr></thead>
            <tbody>{bondList.map(([i, j, r], k) => (
              <tr key={k}><td>{name(atoms, i)}–{name(atoms, j)}</td><td>{r.toFixed(4)}</td><td className="qt-dim">{(covalent(atoms[i].el) + covalent(atoms[j].el)).toFixed(3)}</td></tr>
            ))}</tbody>
          </Table>

          <Table label={`Angles (${angleList.length})`}>
            <thead><tr><th>Atoms</th><th>Angle (°)</th></tr></thead>
            <tbody>{angleList.map((an, i) => (
              <tr key={i}><td>{name(atoms, an.i)}–{name(atoms, an.j)}–{name(atoms, an.k)}</td><td>{an.value.toFixed(2)}</td></tr>
            ))}</tbody>
          </Table>

          <Panel title="If the bonds look wrong">
            <div className="qt-row is-tight"><Num label="Bond tolerance" value={tol} onChange={setTol} min="0.8" max="2" step="0.05" hint="1.2 suits most organic molecules" /></div>
            <p className="qt-hint">
              Two atoms count as bonded when they are closer than this factor times the sum of their covalent radii. That is a drawing rule rather than a calculation of bonding,
              so a long hydrogen bond or an unusual metal contact can be missed, and a crowded structure can gain a bond that is not there. Raise it for metals, lower it for very compressed geometries.
            </p>
          </Panel>

          <div className="qt-actions"><Button variant="secondary" onClick={csv}>Download every bond and angle (CSV)</Button></div>
        </>
      )}
    </>
  )
}
