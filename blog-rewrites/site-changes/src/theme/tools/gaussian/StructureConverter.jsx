import { useMemo, useState } from 'react'
import { TextField } from '@/design-system'
import { Panel, CodeOut, Chart } from '../qe/parts.jsx'
import { MoleculeInput, MoleculeSummary, useChargeMult, kcal } from '../orca/parts.jsx'
import { toXYZ, orcaCoords, countsOf, hill } from '../orca/lib.js'
import { writeGjf, routeLevel } from './lib.js'
import { useGMolecule, MOLECULE_LABEL } from './parts.jsx'

const same = (a, b) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i].x) < 1e-6 && Math.abs(p.y - b[i].y) < 1e-6 && Math.abs(p.z - b[i].z) < 1e-6)

export default function StructureConverter() {
  const m = useGMolecule('methanol')
  const cm = useChargeMult(m.mol)
  const mol = m.mol
  const log = mol?.log
  const [route, setRoute] = useState('')
  const [orcaLine, setOrcaLine] = useState('! r2SCAN-3c Opt Freq TightSCF')
  const defRoute = log?.route ? `#P ${routeLevel(log.route).join(' ')} Opt Freq` : '#P B3LYP/6-31G(d) EmpiricalDispersion=GD3BJ Opt Freq'
  const name = mol ? hill(countsOf(mol.atoms)) : 'molecule'
  // All the geometries of an optimisation, consecutive duplicates removed (the Freq job repeats the last).
  const frames = useMemo(() => {
    if (!log || log.frames.length < 2) return null
    const out = []
    for (const f of log.frames) if (!out.length || !same(out[out.length - 1].atoms, f.atoms)) out.push(f)
    return out.length > 1 ? out : null
  }, [log])
  const traj = frames ? frames.map((f, i) => toXYZ(f.atoms, `step ${i + 1}${f.e != null ? `  E = ${f.e.toFixed(8)} Eh` : ''}`)).join('') : ''
  const withE = frames?.filter((f) => f.e != null) || []
  return (
    <>
      <Panel title="Your structure">
        <MoleculeInput state={m} label={MOLECULE_LABEL} />
        {mol && <MoleculeSummary mol={mol} charge={cm.charge} />}
        {mol && cm.fields}
        {cm.warning}
      </Panel>
      {mol && (
        <>
          <CodeOut title="XYZ file" text={toXYZ(mol.atoms, `${name}  charge ${cm.charge}  multiplicity ${cm.mult}`)} filename={`${name}.xyz`} note="Opens in GaussView, Avogadro, VMD, Chemcraft, Jmol and MolDraw." />
          <Panel title="Gaussian route">
            <TextField label="Route line" value={route || defRoute} onChange={(e) => setRoute(e.target.value)} spellCheck={false} inputClassName="qt-mono" hint={log ? 'Taken from the log, with the job set to Opt Freq: change it as you need.' : undefined} />
          </Panel>
          <CodeOut title="Gaussian input (.gjf)" text={writeGjf({ chk: `${name}.chk`, mem: log?.link0.mem || '8GB', nproc: log?.link0.nprocshared || 8, route: route || defRoute, title: name, charge: cm.charge, mult: cm.mult, atoms: mol.atoms })} filename={`${name}.gjf`} note="Gaussian needs the blank line at the end of the file." />
          <Panel title="ORCA keywords">
            <TextField label="The ! line" value={orcaLine} onChange={(e) => setOrcaLine(e.target.value)} spellCheck={false} inputClassName="qt-mono" />
          </Panel>
          <CodeOut title="ORCA input" text={`${orcaLine.trim()}\n\n${orcaCoords(mol.atoms, cm.charge, cm.mult)}`} filename={`${name}.inp`} />
          {frames && (
            <>
              <CodeOut title={`All ${frames.length} optimisation steps (multi-frame XYZ)`} text={traj} filename={`${name}-trajectory.xyz`} note="Play it as a movie in VMD, Avogadro, Jmol or Chemcraft. Each frame's comment line has its SCF energy." />
              {withE.length > 1 && <Chart title="Energy along the optimisation" filename="gaussian-optimisation" xLabel="Step" yLabel="E − E(last) (kcal/mol)" series={[{ label: 'Energy', points: withE.map((f, i) => [i + 1, kcal(f.e - withE[withE.length - 1].e)]), dots: true }]} height={280} legend={false} />}
            </>
          )}
        </>
      )}
    </>
  )
}
