import { useMemo, useState } from 'react'
import { Button, Notice, SegmentedToggle, Table } from '@/design-system'
import { Panel, Chart, Results, download, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseIrc, parseGaussianLog } from './lib.js'
import { SAMPLE_IRC } from './samples.js'

const UNITS = { kcal: ['kcal/mol', 1], kj: ['kJ/mol', 4.184], ev: ['eV', 1 / 23.060547830619026] }

export default function IrcPlotter() {
  const [text, ui] = useLogInput({ label: 'a Gaussian IRC log', samples: [{ label: 'Load an example', text: SAMPLE_IRC }] })
  const [unit, setUnit] = useState('kcal')
  const t = useDebounced(text, 300)
  const irc = useMemo(() => (t.trim() ? parseIrc(t) : null), [t])
  const isG = useMemo(() => (t.trim() ? parseGaussianLog(t).isGaussian : false), [t])
  const [label, k] = UNITS[unit]
  const pts = irc ? irc.points.map((p) => [p.path, p.relative * k]) : []
  const ends = irc ? { reverse: irc.points[0], forward: irc.points[irc.points.length - 1] } : null
  const oneSided = irc && (!irc.forward || !irc.reverse)

  function csv() {
    if (!irc) return
    download('irc.csv', 'point,path_length,energy_hartree,relative_' + unit + '\n' + irc.points.map((p) => [p.n, p.path, p.energy, +(p.relative * k).toFixed(4)].join(',')).join('\n') + '\n', 'text/csv')
  }

  return (
    <>
      <Panel title="Your IRC log">
        {ui}
        <p className="qt-hint">Needs an IRC job, for example <code className="qt-inline-code">#P B3LYP/6-31G(d) IRC=(CalcFC,MaxPoints=20)</code>. The tool reads the "Summary of reaction path following" table.</p>
      </Panel>
      {t.trim() && !irc && isG && <Notice tone="warning">No IRC summary in this log. An IRC that stopped early, or one still running, has no summary table yet.</Notice>}
      {t.trim() && !irc && !isG && <Notice tone="warning">This does not look like a Gaussian log.</Notice>}
      {irc && (
        <>
          <div><SegmentedToggle label="Energy unit" options={Object.entries(UNITS).map(([v, [l]]) => ({ value: v, label: l }))} value={unit} onChange={setUnit} /></div>
          <Results items={[
            { label: 'Points on the path', value: String(irc.points.length), hint: `${irc.reverse} reverse, ${irc.forward} forward` },
            { label: 'Barrier, reverse side', value: `${(irc.barrierReverse * k).toFixed(2)} ${label}`, hint: 'transition state above the end of the reverse path' },
            { label: 'Barrier, forward side', value: `${(irc.barrierForward * k).toFixed(2)} ${label}`, hint: 'transition state above the end of the forward path' },
          ]} />
          <Chart title="Intrinsic reaction coordinate" filename="irc" xLabel="Path length (amu½ bohr)" yLabel={`Relative energy (${label})`}
            series={[{ label: 'IRC', points: pts, dots: true }]} vlines={[{ x: 0, label: 'TS' }]} legend={false} />
          <div className="qt-actions"><Button size="sm" variant="secondary" iconStart="download" onClick={csv}>Download CSV</Button></div>
          {oneSided && <Notice tone="warning">This IRC only followed one direction. Run it both ways (the default) or with Direction=Reverse as well, so you can show the transition state connects two minima.</Notice>}
          {!oneSided && ends && <Notice tone="info" title="What this shows">The path falls away on both sides of the transition state, which is what connects it to a reactant and a product. Optimise the two end geometries properly before you quote any barrier: the last IRC point is near a minimum, not at one.</Notice>}
          <Table label="Path points">
            <thead><tr><th>Point</th><th>Path length</th><th>Optimisation steps</th><th>Energy (Eh)</th><th>Relative ({label})</th></tr></thead>
            <tbody>{irc.points.map((p) => (
              <tr key={`${p.n}-${p.path}`} className={p.path === 0 ? 'is-highlight' : undefined}>
                <td>{p.n}{p.path === 0 ? ' (TS)' : ''}</td><td>{p.path.toFixed(5)}</td><td>{p.steps}</td>
                <td>{p.energy.toFixed(6)}</td><td>{(p.relative * k).toFixed(3)}</td>
              </tr>
            ))}</tbody>
          </Table>
        </>
      )}
    </>
  )
}
