import { useMemo } from 'react'
import { Notice } from '@/design-system'
import { Panel, useDebounced } from '../qe/parts.jsx'
import { useOutputInput } from './parts.jsx'
import { parseOrcaOutput } from './lib.js'
import { SAMPLE_OPTFREQ } from './samples.js'
import OrbitalDiagram from '../shared/OrbitalDiagram.jsx'

/** ORCA lists every orbital with its occupation and energy in both Eh and eV. */
const ladder = (rows = []) => rows.map((r) => ({ index: r.n, occ: r.occ, ev: r.ev }))

export default function OrcaOrbitalDiagram() {
  const [text, ui] = useOutputInput({ sample: SAMPLE_OPTFREQ, sampleLabel: 'Load an example (water)' })
  const t = useDebounced(text, 300)
  const r = useMemo(() => (t.trim() ? parseOrcaOutput(t) : null), [t])
  const o = r?.orbitals
  const alpha = o ? ladder(o.alpha) : []
  const beta = o && o.beta?.length ? ladder(o.beta) : null
  return (
    <>
      <Panel title="Your ORCA output">
        {ui}
        <p className="qt-hint">ORCA prints the ORBITAL ENERGIES table in every SCF run. The last table in the file is used.</p>
      </Panel>
      {r && !alpha.length && r.isOrca && <Notice tone="warning">No ORBITAL ENERGIES table in this output. Make sure the SCF finished.</Notice>}
      {r && !r.isOrca && t.trim() && <Notice tone="warning">This does not look like an ORCA output file.</Notice>}
      <OrbitalDiagram levels={alpha} beta={beta} open={o && !o.restricted} />
    </>
  )
}
