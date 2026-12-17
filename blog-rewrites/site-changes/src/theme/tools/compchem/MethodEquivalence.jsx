import { useMemo, useState } from 'react'
import { Notice, Table, TextField } from '@/design-system'
import { Panel } from '../qe/parts.jsx'
import { EQUIVALENCE } from '../shared/convert.js'

export default function MethodEquivalence() {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()

  const groups = useMemo(() => {
    if (!term) return EQUIVALENCE
    return EQUIVALENCE.map((g) => ({
      ...g,
      rows: g.rows.filter((r) => [r.what, r.gaussian, r.orca, r.qe, r.note].filter(Boolean).join(' ').toLowerCase().includes(term)),
    })).filter((g) => g.rows.length)
  }, [term])

  const total = groups.reduce((s, g) => s + g.rows.length, 0)

  return (
    <>
      <Panel title="Find a keyword">
        <TextField label="Search" placeholder="Try: dispersion, solvent, memory, opt, def2…" value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="qt-hint">Search any column. Leave it empty to read the whole table.</p>
      </Panel>

      {term && !total && <Notice tone="info">Nothing matches &ldquo;{q}&rdquo;. Try a shorter word, or the name of the thing you want to do rather than the keyword.</Notice>}

      {groups.map((g) => (
        <Panel key={g.group} title={g.group}>
          <Table label={g.group}>
            <thead><tr><th>What you want</th><th>Gaussian</th><th>ORCA</th><th>Quantum ESPRESSO</th></tr></thead>
            <tbody>
              {g.rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.what}</td>
                  <td><code className="qt-inline-code">{r.gaussian}</code></td>
                  <td><code className="qt-inline-code">{r.orca}</code></td>
                  <td><code className="qt-inline-code">{r.qe}</code></td>
                </tr>
              ))}
            </tbody>
          </Table>
          {g.rows.filter((r) => r.note).map((r, i) => <p key={i} className="qt-hint"><strong>{r.what}:</strong> {r.note}</p>)}
        </Panel>
      ))}

      <Notice tone="warning" title="The same name is not always the same method">
        Two programs can spell a method identically and still give different numbers. B3LYP is the famous case: Gaussian&rsquo;s B3LYP uses the VWN3 local correlation functional and most other programs use VWN5,
        which shifts energies by a small but real amount. Default integration grids, default convergence thresholds and default core treatments also differ.
        Do not mix numbers from two programs inside one comparison; pick one program per table of results.
      </Notice>
    </>
  )
}
