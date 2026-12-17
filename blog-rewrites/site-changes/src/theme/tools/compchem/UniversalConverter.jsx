import { useMemo, useState } from 'react'
import { Notice, Select } from '@/design-system'
import { Panel, Num, CodeOut } from '../qe/parts.jsx'
import { useMol, MolInput } from './parts.jsx'
import { PROGRAMS, writeFor } from '../shared/convert.js'

const EXT = { xyz: 'molecule.xyz', gaussian: 'job.gjf', orca: 'job.inp', qe: 'pw.in', nwchem: 'job.nw', psi4: 'job.psi4' }

const JOBS = [
  { value: 'opt-freq', label: 'Optimization + frequencies' },
  { value: 'opt', label: 'Optimization only' },
  { value: 'sp', label: 'Single point' },
]

const ROUTES = {
  gaussian: { 'opt-freq': '#P B3LYP/6-31G(d) EmpiricalDispersion=GD3BJ Opt Freq', opt: '#P B3LYP/6-31G(d) EmpiricalDispersion=GD3BJ Opt', sp: '#P B3LYP/6-311+G(d,p) EmpiricalDispersion=GD3BJ' },
  orca: { 'opt-freq': '! B3LYP def2-SVP D3BJ Opt Freq', opt: '! B3LYP def2-SVP D3BJ Opt', sp: '! B3LYP def2-TZVP D3BJ' },
  qe: { 'opt-freq': 'relax', opt: 'relax', sp: 'scf' },
  nwchem: { 'opt-freq': 'optimize', opt: 'optimize', sp: 'energy' },
  psi4: { 'opt-freq': 'optimize', opt: 'optimize', sp: 'energy' },
}

export default function UniversalConverter() {
  const mol = useMol('water')
  const [program, setProgram] = useState('orca')
  const [job, setJob] = useState('opt-freq')
  const [charge, setCharge] = useState('0')
  const [mult, setMult] = useState('1')
  const [nproc, setNproc] = useState('8')

  const effCharge = mol.mol?.charge != null ? mol.mol.charge : parseInt(charge, 10) || 0
  const effMult = mol.mol?.mult != null ? mol.mol.mult : Math.max(1, parseInt(mult, 10) || 1)
  const n = Math.max(1, parseInt(nproc, 10) || 1)

  const out = useMemo(() => {
    if (!mol.mol) return null
    const opts = {
      charge: effCharge, mult: effMult, nproc: n, nprocs: n,
      route: ROUTES.gaussian[job], keywords: ROUTES.orca[job],
      calculation: ROUTES.qe[job], task: ROUTES[program]?.[job] || 'optimize',
      mem: `${n * 2}GB`, maxcore: 3000,
    }
    try { return writeFor(program, mol.mol.atoms, opts) } catch (e) { return `! ${e.message}` }
  }, [mol.mol, program, job, effCharge, effMult, n])

  const odd = effMult % 2 === 0
  const electrons = mol.mol ? mol.mol.atoms.length : 0

  return (
    <>
      <Panel title="Your structure">
        <MolInput state={mol} />
      </Panel>

      <Panel title="What to write">
        <div className="qt-row">
          <Select label="Program" options={PROGRAMS.map((p) => ({ value: p.key, label: p.name }))} value={program} onValueChange={setProgram} />
          <Select label="Job type" options={JOBS} value={job} onValueChange={setJob} />
        </div>
        <div className="qt-row is-tight">
          <Num label="Charge" value={charge} onChange={setCharge} step="1" />
          <Num label="Spin multiplicity" value={mult} onChange={setMult} min="1" step="1" />
          <Num label="Cores" value={nproc} onChange={setNproc} min="1" step="1" />
        </div>
        {mol.mol?.charge != null && <p className="qt-hint">The charge ({mol.mol.charge}) and multiplicity ({mol.mol.mult}) were read from your file and are being used instead of the boxes above.</p>}
      </Panel>

      {program === 'qe' && (
        <Notice tone="info" title="A molecule in Quantum ESPRESSO">
          pw.x is a plane-wave code, so your molecule goes in a cubic box with vacuum around it, at the Γ point only, with <code className="qt-inline-code">assume_isolated = &apos;martyna-tuckerman&apos;</code>.
          The pseudopotential file names are the SSSP ones: download them from the SSSP library and put them in <code className="qt-inline-code">pseudo_dir</code>.
          For most molecular work a Gaussian-basis code is the easier road; use pw.x when the same system also has to run as a solid or a surface.
        </Notice>
      )}
      {odd && <Notice tone="warning">A multiplicity of {effMult} means an even number of unpaired electrons, which needs an odd electron count. Check the charge and multiplicity go together before you run this.</Notice>}

      {out && <CodeOut title={PROGRAMS.find((p) => p.key === program)?.name} text={out} filename={EXT[program]} note="Change the method and basis set to whatever your work needs: these are sensible starting points, not a recommendation for your system." />}

      {!mol.mol && !mol.error && <Notice tone="info">Paste or upload a structure and the input file appears here.</Notice>}
      {electrons > 60 && <Notice tone="info">{electrons} atoms is a decent size: with this basis set an optimization will take hours rather than minutes. Consider a smaller basis for the optimization and a bigger one for a single point on top.</Notice>}
    </>
  )
}
