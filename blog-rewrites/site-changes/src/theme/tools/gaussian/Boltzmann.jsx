import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, Select, Table, TextField } from '@/design-system'
import { Panel, Chart, Num, Results, download, readFile } from '../qe/parts.jsx'
import { parseGaussianLog } from './lib.js'
import { boltzmann, HARTREE_KCAL } from '../orca/lib.js'
import { SAMPLE_WATER } from './samples.js'

const UNITS = [
  { value: 'eh', label: 'Hartree (Eh)', k: HARTREE_KCAL },
  { value: 'kcal', label: 'kcal/mol', k: 1 },
  { value: 'kj', label: 'kJ/mol', k: 1 / 4.184 },
]
const QUANTITIES = [
  { value: 'G', label: 'Gibbs free energy G (the usual choice)' },
  { value: 'H', label: 'Enthalpy H' },
  { value: 'EZPE', label: 'Electronic energy + ZPE' },
  { value: 'Eel', label: 'Electronic energy only' },
]
const EXAMPLE = 'conf_a   -460.123456   12.10\nconf_b   -460.122987   11.20\nconf_c   -460.121004   15.70\nconf_d   -460.118220    9.40'

export default function Boltzmann() {
  const [text, setText] = useState('')
  const [unit, setUnit] = useState('eh')
  const [quantity, setQuantity] = useState('G')
  const [T, setT] = useState('298.15')
  const [logs, setLogs] = useState([])
  const [err, setErr] = useState('')

  async function onFiles(e) {
    const files = [...(e.target.files || [])]
    if (!files.length) return
    const out = []
    for (const f of files) {
      if (f.size > 150e6) { setErr(`${f.name} is over 150 MB.`); continue }
      const r = parseGaussianLog(await readFile(f))
      const name = f.name.replace(/\.(log|out|txt)$/i, '')
      if (!r.thermo) { out.push({ name, error: r.isGaussian ? 'no Freq job in this log' : 'not a Gaussian log' }); continue }
      out.push({ name, Eel: r.thermo.Eel, EZPE: r.thermo.EZPE, H: r.thermo.H, G: r.thermo.G, T: r.thermo.T, imaginary: r.imaginary.length })
    }
    setErr(''); setLogs(out)
  }

  const typed = useMemo(() => text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l, i) => {
    const parts = l.split(/[\s,;]+/)
    const n = parts.map(Number)
    const named = !isFinite(n[0])
    const e = named ? n[1] : n[0]
    const prop = named ? n[2] : n[1]
    return { name: named ? parts[0] : `#${i + 1}`, e, prop: isFinite(prop) ? prop : null }
  }).filter((r) => isFinite(r.e)), [text])

  const k = UNITS.find((u) => u.value === unit).k
  const temp = parseFloat(T) || 298.15
  const good = logs.filter((l) => !l.error)
  const fromLogs = good.length > 0

  const res = useMemo(() => {
    const rows = fromLogs
      ? good.map((l) => ({ name: l.name, kc: (l[quantity] ?? l.G) * HARTREE_KCAL, prop: null, imaginary: l.imaginary }))
      : typed.map((r) => ({ name: r.name, kc: r.e * k, prop: r.prop, imaginary: 0 }))
    if (!rows.length) return null
    const p = boltzmann(rows.map((r) => r.kc), temp)
    const min = Math.min(...rows.map((r) => r.kc))
    const withProp = rows.every((r) => r.prop != null) && rows.length > 0
    return {
      list: rows.map((r, i) => ({ ...r, rel: r.kc - min, p: p[i] })),
      avg: withProp ? rows.reduce((s, r, i) => s + p[i] * r.prop, 0) : null,
    }
  }, [fromLogs, good, typed, k, temp, quantity])

  function csv() {
    if (!res) return
    download('boltzmann.csv', 'conformer,relative_kcal_mol,population_percent\n' + res.list.map((r) => `${r.name},${r.rel.toFixed(4)},${(r.p * 100).toFixed(4)}`).join('\n') + '\n', 'text/csv')
  }

  const temps = [...new Set(good.map((l) => l.T).filter(Boolean))]

  return (
    <>
      <Panel title="Your conformers">
        <FileInput label="Upload one Gaussian log per conformer" buttonLabel="Upload .log files" accept=".log,.out,.txt" multiple onChange={onFiles} error={err} hint={logs.length ? `${good.length} read${logs.length - good.length ? `, ${logs.length - good.length} skipped` : ''}` : 'Freq jobs: G, H and ZPE are read for you'} />
        {fromLogs && <Select label="Which energy to use" value={quantity} onValueChange={setQuantity} options={QUANTITIES} />}
        {!fromLogs && (
          <>
            <TextField label="Or type them: name, energy, and optionally a property to average" multiline rows={6} spellCheck={false} inputClassName="qt-mono" placeholder={EXAMPLE} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="qt-row is-tight">
              <Select label="Energy unit" value={unit} onValueChange={setUnit} options={UNITS.map((u) => ({ value: u.value, label: u.label }))} />
              <Num label="Temperature (K)" value={T} onChange={setT} min="1" />
            </div>
            <div className="qt-actions">
              <Button size="sm" variant="secondary" onClick={() => { setText(EXAMPLE); setUnit('eh') }}>Load an example</Button>
              <Button size="sm" variant="ghost" onClick={() => { const r = parseGaussianLog(SAMPLE_WATER); setLogs([{ name: 'water (example log)', Eel: r.thermo.Eel, EZPE: r.thermo.EZPE, H: r.thermo.H, G: r.thermo.G, T: r.thermo.T, imaginary: 0 }]) }}>Try with an example log</Button>
            </div>
          </>
        )}
        {fromLogs && <div className="qt-row is-tight"><Num label="Temperature (K)" value={T} onChange={setT} min="1" hint="Use the temperature of the frequency jobs" /></div>}
        {fromLogs && <div className="qt-actions"><Button size="sm" variant="ghost" onClick={() => { setLogs([]); setErr('') }}>Clear the uploaded logs</Button></div>}
      </Panel>

      {logs.some((l) => l.error) && <Notice tone="warning" title="Some files were skipped">{logs.filter((l) => l.error).map((l) => `${l.name}: ${l.error}`).join('; ')}</Notice>}
      {temps.length > 1 && <Notice tone="warning">The logs were run at different temperatures ({temps.join(', ')} K). Populations only mean something when every conformer is at the same temperature.</Notice>}
      {good.some((l) => l.imaginary) && <Notice tone="warning">{good.filter((l) => l.imaginary).map((l) => l.name).join(', ')} {good.filter((l) => l.imaginary).length === 1 ? 'has' : 'have'} imaginary frequencies, so {good.filter((l) => l.imaginary).length === 1 ? 'it is' : 'they are'} not a real minimum. Fix the geometry before trusting the populations.</Notice>}
      {text.trim() && !fromLogs && !typed.length && <Notice tone="warning">No energies found. Write one conformer per line, for example: conf_a -460.123456</Notice>}

      {res && (
        <>
          <Results items={[
            { label: 'Most populated', value: [...res.list].sort((a, b) => b.p - a.p)[0].name, hint: `${(Math.max(...res.list.map((r) => r.p)) * 100).toFixed(1)}% at ${temp} K` },
            { label: 'Conformers above 1%', value: String(res.list.filter((r) => r.p > 0.01).length), hint: `of ${res.list.length}` },
            res.avg != null && { label: 'Boltzmann-weighted property', value: res.avg.toFixed(4) },
          ]} />
          <Table label="Populations">
            <thead><tr><th>Conformer</th><th>Δ{fromLogs ? quantity === 'Eel' ? 'E' : quantity : 'E'} (kcal/mol)</th><th>Population</th>{res.avg != null && <th>Property</th>}</tr></thead>
            <tbody>{res.list.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.rel.toFixed(2)}</td><td>{(r.p * 100).toFixed(2)}%</td>{res.avg != null && <td>{r.prop}</td>}</tr>)}</tbody>
          </Table>
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          {res.list.length > 1 && <Chart title="Populations" filename="boltzmann" xLabel="Relative energy (kcal/mol)" yLabel="Population (%)" height={280} legend={false}
            series={[{ label: 'Population', points: [...res.list].sort((a, b) => a.rel - b.rel).map((r) => [r.rel, r.p * 100]), dots: true }]} />}
          <p className="qt-hint">pᵢ = exp(−ΔGᵢ/RT) / Σ exp(−ΔGⱼ/RT). At 298 K a gap of 1.36 kcal/mol is a factor of ten in population, and 2.7 kcal/mol is a factor of a hundred — so conformers more than about 3 kcal/mol above the lowest rarely matter. Use G, not E, unless you have a reason not to.</p>
        </>
      )}
    </>
  )
}
