import { useMemo, useState } from 'react'
import { Button, Notice, SegmentedToggle, Table } from '@/design-system'
import { Panel, Chart, Results, download, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseScan, parseGaussianLog } from './lib.js'
import { SAMPLE_SCAN } from './samples.js'

const UNITS = { kcal: ['kcal/mol', 1], kj: ['kJ/mol', 4.184], ev: ['eV', 1 / 23.060547830619026] }

export default function ScanPlotter() {
  const [text, ui] = useLogInput({ label: 'a Gaussian scan log', samples: [{ label: 'Load an example (O–H stretch)', text: SAMPLE_SCAN }] })
  const [unit, setUnit] = useState('kcal')
  const t = useDebounced(text, 300)
  const scan = useMemo(() => (t.trim() ? parseScan(t) : null), [t])
  const isG = useMemo(() => (t.trim() ? parseGaussianLog(t).isGaussian : false), [t])
  const [label, k] = UNITS[unit]

  const pts = scan ? scan.points.map((p) => [p.coords[scan.scanned] ?? p.n, p.relative * k]) : []
  const lowest = scan ? scan.points.reduce((a, b) => (b.energy < a.energy ? b : a)) : null
  const highest = scan ? scan.points.reduce((a, b) => (b.energy > a.energy ? b : a)) : null
  const isAngle = scan && /^[AD]/.test(scan.scanned || '')

  function csv() {
    if (!scan) return
    const head = ['point', scan.scanned || 'coordinate', 'energy_hartree', `relative_${unit}`]
    download('scan.csv', head.join(',') + '\n' + scan.points.map((p) => [p.n, p.coords[scan.scanned] ?? '', p.energy, +(p.relative * k).toFixed(4)].join(',')).join('\n') + '\n', 'text/csv')
  }

  return (
    <>
      <Panel title="Your scan log">
        {ui}
        <p className="qt-hint">Needs a relaxed scan: <code className="qt-inline-code">Opt=ModRedundant</code> with a line such as <code className="qt-inline-code">B 1 2 S 10 0.05</code>. The tool reads the "Summary of Optimized Potential Surface Scan" table Gaussian prints at the end.</p>
      </Panel>
      {t.trim() && !scan && isG && <Notice tone="warning">No scan summary in this log. A rigid scan (Scan instead of Opt=ModRedundant) writes no summary table, and an unfinished scan has none yet.</Notice>}
      {t.trim() && !scan && !isG && <Notice tone="warning">This does not look like a Gaussian log.</Notice>}
      {scan && (
        <>
          <div><SegmentedToggle label="Energy unit" options={Object.entries(UNITS).map(([v, [l]]) => ({ value: v, label: l }))} value={unit} onChange={setUnit} /></div>
          <Results items={[
            { label: 'Points', value: String(scan.points.length), hint: `scanning ${scan.scanned || 'an unnamed coordinate'}` },
            { label: 'Lowest point', value: `${(lowest.coords[scan.scanned] ?? lowest.n).toFixed(isAngle ? 1 : 3)}${isAngle ? '°' : ' Å'}`, hint: `${lowest.energy.toFixed(6)} Eh` },
            { label: 'Highest point above the minimum', value: `${(scan.barrier * k).toFixed(2)} ${label}`, hint: `at ${(highest.coords[scan.scanned] ?? highest.n).toFixed(isAngle ? 1 : 3)}${isAngle ? '°' : ' Å'}` },
          ]} />
          <Chart title="Potential energy surface scan" filename="scan" xLabel={scan.scanned ? `${scan.scanned} (${isAngle ? 'degrees' : 'Å'})` : 'Scan point'} yLabel={`Relative energy (${label})`}
            series={[{ label: 'Scan', points: pts, dots: true }]} legend={false} />
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          <Table label="Scan points">
            <thead><tr><th>Point</th>{scan.names.map((n) => <th key={n}>{n}</th>)}<th>Energy (Eh)</th><th>Relative ({label})</th></tr></thead>
            <tbody>{scan.points.map((p) => (
              <tr key={p.n}>
                <td>{p.n}</td>
                {scan.names.map((n) => <td key={n}>{p.coords[n] == null ? '–' : p.coords[n].toFixed(4)}</td>)}
                <td>{p.energy.toFixed(6)}</td>
                <td>{(p.relative * k).toFixed(3)}</td>
              </tr>
            ))}</tbody>
          </Table>
          <p className="qt-hint">A relaxed scan optimises everything else at each step, so the curve is a path on the potential energy surface, not a true reaction barrier. The maximum here is a good starting guess for a transition-state search — give it to the input generator with Opt=(TS,CalcFC,NoEigenTest).</p>
        </>
      )}
    </>
  )
}
