import { useState } from 'react'
import { Button, Checkbox, FileInput, Notice, Table, Tabs, TextField } from '@/design-system'
import { Panel, Num, Results, readFile } from '../qe/parts.jsx'
import { HARTREE_KCAL, HARTREE_KJ, R_KCAL, eyring, standardStateKcal } from '../orca/lib.js'
import { parseGaussianLog } from './lib.js'
import { SAMPLE_WATER } from './samples.js'

// One species: its name, coefficient, and the numbers from its log (all editable), plus an optional
// single-point energy at a higher level that replaces E(el).
const blank = (name, n = '1') => ({ name, n, e: '', zpe: '', h: '', g: '', sp: '', T: null, file: '' })
const fromLog = (row, text, file) => {
  const r = parseGaussianLog(text)
  const th = r.thermo
  if (!th) return { ...row, file, err: r.isGaussian ? 'No thermochemistry in this log: it needs a Freq job.' : 'Not a Gaussian log.' }
  return { ...row, file, err: '', e: th.Eel.toFixed(8), zpe: th.zpe.toFixed(6), h: th.hCorr.toFixed(6), g: th.gCorr.toFixed(6), T: th.T, imag: r.imaginary.length, name: row.name || file.replace(/\.(log|out)$/i, '') }
}
const val = (s) => (String(s).trim() === '' ? NaN : parseFloat(s))

function Species({ title, rows, setRows }) {
  const upd = (i, patch) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  async function onFile(i, e) { const f = e.target.files?.[0]; if (!f) return; upd(i, fromLog(rows[i], await readFile(f), f.name)) }
  return (
    <Panel title={title}>
      {rows.map((r, i) => (
        <div key={i} className="qt-struct">
          <div className="qt-row is-tight">
            <TextField label="Name" value={r.name} onChange={(e) => upd(i, { name: e.target.value })} />
            <Num label="Coefficient" value={r.n} onChange={(v) => upd(i, { n: v })} min="0" />
            <FileInput label="Frequency log" buttonLabel={r.file ? 'Replace .log' : 'Upload .log'} accept=".log,.out,.txt" onChange={(e) => onFile(i, e)} error={r.err} hint={r.file ? `${r.file}${r.T ? `, ${r.T} K` : ''}${r.imag ? ` · ${r.imag} imaginary!` : ''}` : undefined} />
          </div>
          <div className="qt-row is-tight">
            <Num label="E(el), Eh" value={r.e} onChange={(v) => upd(i, { e: v })} />
            <Num label="ZPE correction" value={r.zpe} onChange={(v) => upd(i, { zpe: v })} />
            <Num label="Correction to H" value={r.h} onChange={(v) => upd(i, { h: v })} />
            <Num label="Correction to G" value={r.g} onChange={(v) => upd(i, { g: v })} />
            <Num label="Better single point, Eh" optional value={r.sp} onChange={(v) => upd(i, { sp: v })} hint="Replaces E(el)" />
          </div>
        </div>
      ))}
      <div className="qt-actions">
        <Button size="sm" variant="secondary" iconStart="plus" onClick={() => setRows([...rows, blank('')])}>Add a species</Button>
        {rows.length > 1 && <Button size="sm" variant="ghost" iconStart="minus" onClick={() => setRows(rows.slice(0, -1))}>Remove last</Button>}
      </div>
    </Panel>
  )
}

/** Σ n·(E + corr) for a quantity, or NaN if a number is missing. */
function total(rows, corr) {
  let s = 0
  for (const r of rows) {
    const n = val(r.n) || 0, e = val(r.sp) || val(r.e), c = corr ? val(r[corr]) : 0
    if (!isFinite(e) || !isFinite(c)) return NaN
    s += n * (e + c)
  }
  return s
}
const moles = (rows) => rows.reduce((s, r) => s + (val(r.n) || 0), 0)

export default function Thermochemistry() {
  const [tab, setTab] = useState('reaction')
  const [reac, setReac] = useState([blank('A'), blank('B')])
  const [prod, setProd] = useState([blank('C')])
  const [ts, setTs] = useState([blank('TS')])
  const [T, setT] = useState('298.15')
  const [std, setStd] = useState(true)
  const temp = parseFloat(T) || 298.15
  const other = tab === 'reaction' ? prod : ts
  const dn = moles(other) - moles(reac)
  const corr = std ? dn * standardStateKcal(temp) : 0
  const d = (c) => { const x = (total(other, c) - total(reac, c)) * HARTREE_KCAL; return isFinite(x) ? x : null }
  const rows = [['ΔE (electronic)', d(null), false], ['ΔE + ZPE', d('zpe'), false], ['ΔH', d('h'), false], ['ΔG', d('g'), true]]
  const dG = rows[3][1] != null ? rows[3][1] + corr : null
  const temps = [...reac, ...other].map((r) => r.T).filter(Boolean)
  const all = [...reac, ...other]
  // 2 H2O → (H2O)2: water read from the example log; the dimer's numbers are illustrative.
  function example() {
    const w = fromLog(blank('H2O'), SAMPLE_WATER, 'water.log')
    setTab('reaction'); setReac([{ ...w, n: '2' }]); setProd([{ ...blank('(H2O)2, illustrative numbers'), e: '-152.83090700', zpe: '0.044020', h: '0.053510', g: '0.022480' }])
  }
  return (
    <>
      <div><Tabs label="Quantity" variant="pill" tabs={[{ value: 'reaction', label: 'Reaction energy' }, { value: 'barrier', label: 'Barrier and rate' }]} value={tab} onChange={setTab} /></div>
      <p className="qt-hint">Upload the log of each species' frequency job (Freq or Opt Freq): the numbers are read for you, in your browser. Or type them in Hartree. <Button size="sm" variant="ghost" onClick={example}>Load an example</Button></p>
      <Species title="Reactants" rows={reac} setRows={setReac} />
      {tab === 'reaction' ? <Species title="Products" rows={prod} setRows={setProd} /> : <Species title="Transition state" rows={ts} setRows={setTs} />}
      <Panel title="Conditions">
        <div className="qt-row is-tight"><Num label="Temperature (K)" value={T} onChange={setT} min="1" hint="The temperature of the frequency jobs" /></div>
        <Checkbox label="Standard state 1 mol/L (reactions in solution)" description={`Gaussian's G is for 1 atm. Adds RT·ln(24.46) = ${standardStateKcal(temp).toFixed(3)} kcal/mol per mole of species gained (× Δn = ${dn}).`} checked={std} onChange={(e) => setStd(e.target.checked)} />
      </Panel>
      {new Set(temps).size > 1 && <Notice tone="warning">The logs were run at different temperatures ({[...new Set(temps)].join(', ')} K). Use the same temperature for every species.</Notice>}
      {all.some((r) => r.imag && r !== ts[0]) && <Notice tone="warning">A reactant or product has an imaginary frequency, so it is not a minimum. Fix it first with the imaginary frequency fixer.</Notice>}
      {dG == null && rows.every((x) => x[1] == null) ? <Notice tone="info">Give every species E(el) at least, by uploading its log or typing it.</Notice> : (
        <>
          <Results items={[
            dG != null && { label: tab === 'reaction' ? 'ΔG (reaction)' : 'ΔG‡ (barrier)', value: `${dG.toFixed(2)} kcal/mol`, hint: `${(dG / HARTREE_KCAL * HARTREE_KJ).toFixed(2)} kJ/mol${std && dn ? ` · includes ${corr.toFixed(2)} kcal/mol standard-state correction` : ''}` },
            dG != null && tab === 'reaction' && { label: 'Equilibrium constant K', value: Math.exp(-dG / (R_KCAL * temp)).toExponential(3) },
            dG != null && tab === 'barrier' && { label: 'Rate constant k (Eyring)', value: `${eyring(dG, temp).toExponential(3)} ${dn === 0 ? 's⁻¹' : '(M⁻¹ s⁻¹ per order)'}`, hint: 'Transmission coefficient 1' },
          ]} />
          <Table label="Reaction energies">
            <thead><tr><th>Quantity</th><th>kcal/mol</th><th>kJ/mol</th></tr></thead>
            <tbody>{rows.map(([k, v, isG]) => { const x = v == null ? null : v + (isG ? corr : 0); return <tr key={k}><td>{k}{isG && std && dn ? ' (1 M)' : ''}</td><td>{x == null ? '–' : x.toFixed(2)}</td><td>{x == null ? '–' : (x / HARTREE_KCAL * HARTREE_KJ).toFixed(2)}</td></tr> })}</tbody>
          </Table>
          <p className="qt-hint">Use the same method, basis set and solvent model for every species. With a better single-point energy, the corrections come from the frequency job and E(el) from the single point: G = E(SP) + G-correction.</p>
        </>
      )}
    </>
  )
}
