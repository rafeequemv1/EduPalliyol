import { useMemo } from 'react'
import { Notice } from '@/design-system'
import { Panel, useDebounced } from '../qe/parts.jsx'
import { useLogInput } from './parts.jsx'
import { parseGaussianLog } from './lib.js'
import { SAMPLE_WATER } from './samples.js'
import OrbitalDiagram from '../shared/OrbitalDiagram.jsx'

const EV = 27.211386245988

/** Gaussian prints eigenvalues in Hartree, occupied then virtual, per spin. */
function ladder(occ = [], virt = []) {
  const o = occ.map((eh, i) => ({ index: i, occ: 2, ev: eh * EV }))
  const v = virt.map((eh, i) => ({ index: occ.length + i, occ: 0, ev: eh * EV }))
  return [...o, ...v]
}

export default function GaussianOrbitalDiagram() {
  const [text, ui] = useLogInput({ label: 'a Gaussian log', samples: [{ label: 'Load an example (water)', text: SAMPLE_WATER }] })
  const t = useDebounced(text, 300)
  const r = useMemo(() => (t.trim() ? parseGaussianLog(t) : null), [t])
  const o = r?.orbitals
  const alpha = o ? ladder(o.aOcc, o.aVirt) : []
  const beta = o && o.bOcc?.length ? ladder(o.bOcc, o.bVirt) : null
  return (
    <>
      <Panel title="Your Gaussian log">
        {ui}
        <p className="qt-hint">Any Gaussian job prints orbital energies when the route has <code className="qt-inline-code">Pop=Full</code>, and #P prints the frontier ones on its own. The last set in the log is used.</p>
      </Panel>
      {r && !alpha.length && r.isGaussian && <Notice tone="warning">No orbital eigenvalues in this log. Add <code className="qt-inline-code">Pop=Full</code> (or use #P) and run it again.</Notice>}
      {r && !r.isGaussian && t.trim() && <Notice tone="warning">This does not look like a Gaussian log.</Notice>}
      <OrbitalDiagram levels={alpha} beta={beta} open={!!r?.frontier?.open} />
    </>
  )
}
