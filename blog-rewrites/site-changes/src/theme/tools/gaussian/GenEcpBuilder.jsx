import { useMemo, useState } from 'react'
import { Notice, Select, Table, TextField } from '@/design-system'
import { Panel, CodeOut } from '../qe/parts.jsx'
import { MoleculeInput, MoleculeSummary, useChargeMult } from '../orca/parts.jsx'
import { zOf, countsOf, hill } from '../orca/lib.js'
import { genBlocks, elementsOf, heavy, basisCovers, writeGjf } from './lib.js'
import { GEN_BASES, ecpOf } from './methods.js'
import { useGMolecule, MOLECULE_LABEL } from './parts.jsx'

const PD = '9\nPdCl2(NH3)2, trans (a starting guess)\nPd   0.000000   0.000000   0.000000\nCl   2.310000   0.000000   0.000000\nCl  -2.310000   0.000000   0.000000\nN    0.000000   2.050000   0.000000\nN    0.000000  -2.050000   0.000000\nH    0.950000   2.420000   0.000000\nH   -0.475000   2.420000   0.823000\nH   -0.475000   2.420000  -0.823000\nH    0.950000  -2.420000   0.000000\n'

export default function GenEcpBuilder() {
  const m = useGMolecule(PD)
  const cm = useChargeMult(m.mol)
  const [light, setLight] = useState('6-31G(d)')
  const [heavyB, setHeavyB] = useState('LANL2DZ')
  const [own, setOwn] = useState({})
  const [method, setMethod] = useState('B3LYP')
  const [job, setJob] = useState('Opt Freq EmpiricalDispersion=GD3BJ')
  const mol = m.mol
  const els = mol ? elementsOf(mol.atoms) : []
  const defaultFor = (el) => (heavy(el) || !basisCovers(light, el) ? heavyB : light)
  const assign = Object.fromEntries(els.map((el) => [el, own[el] || defaultFor(el)]))
  const ecp = Object.fromEntries(els.map((el) => [el, ecpOf(assign[el], zOf(el))]).filter(([, e]) => e))
  const problems = els.filter((el) => !basisCovers(assign[el], el))
  const g = useMemo(() => (els.length ? genBlocks(els, assign, ecp) : null), [JSON.stringify(assign), JSON.stringify(ecp), els.join()])
  const route = g ? `#P ${method.trim() || 'B3LYP'}/${g.keyword} ${job.trim()}`.trim() : ''
  const block = g ? `${g.basis}\n${g.ecp ? '\n' + g.ecp + '\n' : ''}` : ''
  const name = mol ? hill(countsOf(mol.atoms)) : 'molecule'
  const options = GEN_BASES.map((b) => ({ value: b, label: b }))
  return (
    <>
      <Panel title="1. Molecule">
        <MoleculeInput state={m} label={MOLECULE_LABEL} />
        {mol && <MoleculeSummary mol={mol} charge={cm.charge} />}
        {mol && cm.fields}
        {cm.warning}
      </Panel>
      {mol && (
        <Panel title="2. Basis set for each element">
          <div className="qt-row">
            <Select label="Light atoms (default)" value={light} onValueChange={(v) => { setLight(v); setOwn({}) }} options={options.filter((o) => !['LANL2DZ', 'SDD'].includes(o.value))} />
            <Select label="Heavy atoms (default)" value={heavyB} onValueChange={(v) => { setHeavyB(v); setOwn({}) }} options={[{ value: 'LANL2DZ', label: 'LANL2DZ (with ECP)' }, { value: 'SDD', label: 'SDD (with ECP)' }]} />
          </div>
          <Table label="Basis per element">
            <thead><tr><th>Element</th><th>Atoms</th><th>Basis set</th><th>ECP</th></tr></thead>
            <tbody>
              {els.map((el) => (
                <tr key={el}>
                  <td><b>{el}</b> (Z = {zOf(el)})</td>
                  <td>{countsOf(mol.atoms)[el]}</td>
                  <td><Select label={`Basis for ${el}`} hideLabel value={assign[el]} onValueChange={(v) => setOwn({ ...own, [el]: v })} options={options} /></td>
                  <td>{ecp[el] ? `${ecp[el]} (core electrons replaced)` : 'None (all-electron)'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          {problems.length > 0 && <Notice tone="danger" title="Not covered">{problems.map((el) => `${el}: ${assign[el]}`).join(', ')}. This basis set does not exist for {problems.length > 1 ? 'these elements' : 'this element'} in Gaussian: choose LANL2DZ, SDD or a def2 basis.</Notice>}
          {els.some((el) => zOf(el) > 36 && /^Def2/.test(assign[el])) && <Notice tone="warning">Def2 basis sets on elements beyond Kr need their def2 ECP too. Easier: use Def2TZVP in the route for every atom (Gaussian adds the ECPs itself), or download the basis and ECP in Gaussian format from the Basis Set Exchange.</Notice>}
        </Panel>
      )}
      {g && (
        <>
          <Panel title="3. Route">
            <div className="qt-row">
              <TextField label="Method" value={method} onChange={(e) => setMethod(e.target.value)} spellCheck={false} inputClassName="qt-mono" />
              <TextField label="Job and other keywords" value={job} onChange={(e) => setJob(e.target.value)} spellCheck={false} inputClassName="qt-mono" />
            </div>
            <p className="qt-summary"><code className="qt-inline-code">{route}</code></p>
            <p className="qt-hint">{g.keyword === 'GenECP' ? 'GenECP: Gaussian reads the basis per element and then the effective core potentials, after the geometry.' : 'Gen: no element here needs an ECP, so only the basis block is read.'}</p>
          </Panel>
          <CodeOut title={`${g.keyword} block (paste after the geometry and one blank line)`} text={block} filename={`${name}-${g.keyword.toLowerCase()}.txt`} note="Order after the geometry: one blank line, the basis block ending with ****, one blank line, the ECP block, one blank line at the end of the file." />
          <CodeOut title="Complete input" text={writeGjf({ chk: `${name}.chk`, mem: '16GB', nproc: 8, route, title: `${name} with mixed basis`, charge: cm.charge, mult: cm.mult, atoms: mol.atoms, sections: [g.basis, g.ecp] })} filename={`${name}.gjf`} />
        </>
      )}
    </>
  )
}
