// The orbital energy-level diagram and the conceptual-DFT descriptors, shared by the Gaussian and
// ORCA tools. Each program's screen parses its own output and hands over a normalised list of
// levels: { index, occ (0–2), ev }.
import { Notice, Table } from '@/design-system'
import { Results } from '../qe/parts.jsx'
import { frontierDescriptors, DESCRIPTOR_NOTES } from './descriptors.js'

/**
 * A ladder of levels around the gap. `levels` is one spin's worth (restricted), or pass `beta` for
 * the second ladder of an open-shell molecule.
 */
function Ladder({ levels, title, around = 8, height = 360 }) {
  if (!levels.length) return null
  const homoAt = levels.reduce((best, l, i) => (l.occ > 0.5 ? i : best), -1)
  const lo = Math.max(0, homoAt - around + 1)
  const hi = Math.min(levels.length, homoAt + around + 1)
  const shown = levels.slice(lo, hi)
  const es = shown.map((l) => l.ev)
  const min = Math.min(...es), max = Math.max(...es)
  const pad = Math.max(0.4, (max - min) * 0.08)
  const y0 = min - pad, y1 = max + pad
  const H = height, W = 420, L = 58, R = 18, T = 16, B = 28
  const y = (e) => T + (H - T - B) * (1 - (e - y0) / (y1 - y0 || 1))
  const ticks = 6
  return (
    <figure className="qt-orb">
      <figcaption className="qt-orb-title">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: orbital energy levels in eV`} className="qt-orb-svg">
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--line)" />
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const e = y0 + ((y1 - y0) * i) / ticks
          return (
            <g key={i}>
              <line x1={L - 4} y1={y(e)} x2={L} y2={y(e)} stroke="var(--line)" />
              <text x={L - 8} y={y(e) + 4} textAnchor="end" fontSize="11" fill="var(--ink-muted)">{e.toFixed(1)}</text>
            </g>
          )
        })}
        <text x={14} y={H / 2} fontSize="12" fill="var(--ink-muted)" transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle">Energy (eV)</text>
        {shown.map((l) => {
          const isHomo = l.index === levels[homoAt]?.index
          const isLumo = homoAt + 1 < levels.length && l.index === levels[homoAt + 1]?.index
          const key = isHomo ? 'homo' : isLumo ? 'lumo' : l.occ > 0.5 ? 'occ' : 'virt'
          const colour = key === 'homo' ? 'var(--primary)' : key === 'lumo' ? '#d4792a' : key === 'occ' ? 'var(--ink)' : 'var(--ink-muted)'
          return (
            <g key={l.index}>
              <line x1={L + 40} y1={y(l.ev)} x2={W - R - 110} y2={y(l.ev)} stroke={colour} strokeWidth={isHomo || isLumo ? 3 : 1.6} strokeDasharray={l.occ > 0.5 ? undefined : '5 4'} />
              {(isHomo || isLumo) && <text x={W - R - 102} y={y(l.ev) + 4} fontSize="12" fontWeight="700" fill={colour}>{isHomo ? 'HOMO' : 'LUMO'} ({l.ev.toFixed(2)} eV)</text>}
            </g>
          )
        })}
      </svg>
      <p className="qt-hint">Solid lines are filled orbitals, dashed ones empty. Showing {shown.length} of {levels.length} orbitals around the gap.</p>
    </figure>
  )
}

export default function OrbitalDiagram({ levels, beta = null, open = false, note = null }) {
  if (!levels?.length) return null
  const homoAt = levels.reduce((best, l, i) => (l.occ > 0.5 ? i : best), -1)
  const homo = homoAt >= 0 ? levels[homoAt] : null
  const lumo = homoAt >= 0 && homoAt + 1 < levels.length ? levels[homoAt + 1] : null
  // Open shell: the true frontier is the highest occupied and lowest empty of either spin.
  let hEv = homo?.ev, lEv = lumo?.ev
  if (beta?.length) {
    const bAt = beta.reduce((best, l, i) => (l.occ > 0.5 ? i : best), -1)
    if (bAt >= 0) hEv = Math.max(hEv ?? -Infinity, beta[bAt].ev)
    if (bAt >= 0 && bAt + 1 < beta.length) lEv = Math.min(lEv ?? Infinity, beta[bAt + 1].ev)
  }
  const d = hEv != null && lEv != null ? frontierDescriptors(hEv, lEv) : null
  const show = [
    ['gap', d?.gap], ['ip', d?.ip], ['ea', d?.ea], ['electronegativity', d?.electronegativity],
    ['chemicalPotential', d?.chemicalPotential], ['hardness', d?.hardness], ['softness', d?.softness],
    ['electrophilicity', d?.electrophilicity], ['maxElectronTransfer', d?.maxElectronTransfer],
  ]
  return (
    <>
      <Results items={[
        d && { label: 'HOMO', value: `${d.homo.toFixed(3)} eV` },
        d && { label: 'LUMO', value: `${d.lumo.toFixed(3)} eV` },
        d && { label: 'HOMO–LUMO gap', value: `${d.gap.toFixed(3)} eV`, hint: d.gapNm ? `${d.gapNm.toFixed(0)} nm, if it were a transition` : undefined },
      ]} />
      {note}
      <div className="qt-orbs">
        <Ladder levels={levels} title={beta?.length ? 'Alpha (spin up)' : 'Orbital energies'} />
        {beta?.length > 0 && <Ladder levels={beta} title="Beta (spin down)" />}
      </div>
      {open && !beta?.length && <Notice tone="info">This is an open-shell calculation, but only one set of orbitals was found in the output.</Notice>}
      {d && (
        <>
          <Table label="Conceptual-DFT descriptors">
            <thead><tr><th>Quantity</th><th>Value</th><th>Units</th><th>What it means</th></tr></thead>
            <tbody>{show.filter(([, v]) => v != null).map(([k, v]) => (
              <tr key={k}>
                <td>{k === 'gap' ? 'HOMO–LUMO gap' : k === 'ip' ? 'Ionisation potential (IP)' : k === 'ea' ? 'Electron affinity (EA)' : k === 'maxElectronTransfer' ? 'ΔN max' : k[0].toUpperCase() + k.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase()}</td>
                <td>{v.toFixed(3)}</td>
                <td>{DESCRIPTOR_NOTES[k]?.[0]}</td>
                <td className="qt-dim">{DESCRIPTOR_NOTES[k]?.[1]}</td>
              </tr>
            ))}</tbody>
          </Table>
          <p className="qt-hint">
            IP and EA here are Koopmans&rsquo; estimates from the orbital energies, not ΔSCF values: they are useful for comparing
            similar molecules, not for quoting absolute numbers. Orbital energies also depend strongly on the functional — compare
            molecules computed the same way, and never mix results from different methods in one table.
          </p>
        </>
      )}
    </>
  )
}
