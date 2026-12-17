import { useMemo, useState } from 'react'
import { Notice, Select, Table } from '@/design-system'
import { CodeOut, Panel, Results } from '../qe/parts.jsx'

const SYSTEMS = [
  { value: 'organic', label: 'Organic or main-group molecule' },
  { value: 'anion', label: 'Anion, or something with lone pairs that matter' },
  { value: 'noncovalent', label: 'Non-covalent complex (hydrogen bonds, π stacking, host–guest)' },
  { value: 'tm', label: 'Transition-metal complex' },
  { value: 'radical', label: 'Radical or open-shell species' },
  { value: 'heavy', label: 'Contains a heavy element (beyond krypton)' },
]
const GOALS = [
  { value: 'geometry', label: 'Geometry and frequencies' },
  { value: 'energy', label: 'Accurate reaction or binding energy' },
  { value: 'ts', label: 'Transition state and barrier' },
  { value: 'uvvis', label: 'UV-Vis spectrum (excited states)' },
  { value: 'nmr', label: 'NMR chemical shifts' },
  { value: 'ir', label: 'IR or Raman spectrum' },
]
const SIZES = [
  { value: 'small', label: 'Up to about 30 atoms' },
  { value: 'medium', label: 'About 30–100 atoms' },
  { value: 'large', label: 'More than 100 atoms' },
]
const SOLVENTS = [
  { value: 'none', label: 'Gas phase' },
  { value: 'water', label: 'Water' },
  { value: 'dcm', label: 'Dichloromethane' },
  { value: 'thf', label: 'THF' },
  { value: 'toluene', label: 'Toluene' },
  { value: 'dmso', label: 'DMSO' },
]
const SOLVENT_KW = { water: 'Water', dcm: 'DiChloroMethane', thf: 'TetraHydroFuran', toluene: 'Toluene', dmso: 'DiMethylSulfoxide' }

function advise({ system, goal, size, solvent }) {
  const notes = []
  // The functional.
  let func = 'B3LYP', disp = 'GD3BJ'
  if (goal === 'uvvis') { func = 'CAM-B3LYP'; notes.push('Range-separated functionals such as CAM-B3LYP or ωB97X-D are needed for charge-transfer excitations; plain B3LYP puts them far too low in energy.') }
  else if (goal === 'nmr') { func = 'mPW1PW91'; disp = null; notes.push('mPW1PW91 and ωB97X-D are the usual choices for NMR shieldings. Whatever you pick, compute TMS at exactly the same level.') }
  else if (system === 'noncovalent' || goal === 'energy') { func = 'M062X'; disp = system === 'noncovalent' ? null : 'GD3'; notes.push('M06-2X already includes much of the medium-range dispersion, so it is a good single choice for non-covalent complexes and barrier heights.') }
  else if (system === 'tm') { func = 'TPSSh'; notes.push('Transition metals are sensitive to the amount of exact exchange. TPSSh, B3LYP-D3 and ωB97X-D often disagree: test at least two against anything you know experimentally.') }
  else if (system === 'radical') { notes.push('For radicals, check ⟨S²⟩ in the output. Much above S(S+1) means spin contamination, and the energies are not trustworthy.') }

  // The basis set.
  let basis = '6-31G(d)'
  if (system === 'heavy') { basis = 'Def2SVP'; notes.push('def2 basis sets bring their own effective core potential for elements beyond krypton, which is why they are the easy choice here. In Gaussian they are written without the hyphen: Def2SVP, Def2TZVP.') }
  else if (system === 'anion') { basis = '6-31+G(d,p)'; notes.push('Anions and lone pairs need diffuse functions (the + sign). Without them the energy of an anion is badly wrong.') }
  else if (system === 'tm') basis = 'Def2SVP'
  else if (goal === 'nmr') basis = '6-311+G(2d,p)'
  else if (goal === 'uvvis') basis = '6-31+G(d)'
  if (size === 'large' && basis.startsWith('6-311')) { basis = '6-31G(d)'; notes.push('A triple-zeta basis on more than a hundred atoms is expensive. Optimise with 6-31G(d), then do a single-point energy with the larger basis.') }

  const bigBasis = system === 'heavy' || system === 'tm' ? 'Def2TZVP' : basis.includes('+') ? '6-311+G(2d,p)' : '6-311G(d,p)'
  const jobs = goal === 'ts' ? 'Opt=(TS,CalcFC,NoEigenTest) Freq'
    : goal === 'uvvis' ? 'TD(NStates=10)'
      : goal === 'nmr' ? 'NMR'
        : goal === 'ir' ? 'Opt Freq'
          : goal === 'energy' ? 'Opt Freq' : 'Opt Freq'
  const scrf = solvent !== 'none' ? ` SCRF=(SMD,Solvent=${SOLVENT_KW[solvent]})` : ''
  const dispKw = disp ? ` EmpiricalDispersion=${disp}` : ''
  const prefix = system === 'radical' ? 'U' : ''
  const route = `#P ${prefix}${func}/${basis}${dispKw} ${jobs}${scrf}`
  const single = goal === 'energy' || goal === 'ts'
    ? `#P ${prefix}${system === 'noncovalent' ? 'DLPNO-free alternative: M062X' : func}/${bigBasis}${dispKw}${scrf} Geom=Check Guess=Read`
    : null

  if (goal === 'energy') notes.push('The usual recipe is to optimise and run frequencies with the smaller basis, then take a single-point energy with the larger one: G = E(single point) + the thermal correction to G from the frequency job.')
  if (goal === 'ts') notes.push('Follow the transition state with an IRC to show it connects your reactant and product. One imaginary frequency, and only one, means it is a real transition state.')
  if (solvent !== 'none') notes.push('SMD is the recommended model for solvation free energies. For a reaction in solution, also add the 1 atm → 1 mol/L correction, which the thermochemistry tool does for you.')
  if (size === 'large') notes.push('Over a hundred atoms, make sure you ask for enough memory (%Mem) and that the optimisation starts from a sensible geometry: a bad start costs far more than a bigger basis.')

  return { route, single, func, basis, bigBasis, notes }
}

export default function MethodAdvisor() {
  const [system, setSystem] = useState('organic')
  const [goal, setGoal] = useState('geometry')
  const [size, setSize] = useState('small')
  const [solvent, setSolvent] = useState('none')
  const r = useMemo(() => advise({ system, goal, size, solvent }), [system, goal, size, solvent])

  return (
    <>
      <Panel title="What are you computing?">
        <div className="qt-row is-tight">
          <Select label="The system" value={system} onValueChange={setSystem} options={SYSTEMS} />
          <Select label="What you need from it" value={goal} onValueChange={setGoal} options={GOALS} />
        </div>
        <div className="qt-row is-tight">
          <Select label="How big it is" value={size} onValueChange={setSize} options={SIZES} />
          <Select label="Solvent" value={solvent} onValueChange={setSolvent} options={SOLVENTS} />
        </div>
      </Panel>
      <Results items={[
        { label: 'Functional', value: r.func },
        { label: 'Basis set', value: r.basis, hint: r.single ? `single point with ${r.bigBasis}` : undefined },
        { label: 'Solvent model', value: solvent === 'none' ? 'None (gas phase)' : `SMD, ${SOLVENTS.find((s) => s.value === solvent).label}` },
      ]} />
      <CodeOut title="Route line" filename="route.txt" text={r.route} note="Paste this into the input generator, which writes the rest of the file." />
      {r.single && <CodeOut title="Then a single-point energy on that geometry" filename="route-sp.txt" text={r.single} note="Geom=Check Guess=Read reads the geometry and orbitals from the checkpoint file of the first job." />}
      <Table label="Why these choices">
        <thead><tr><th>Point</th></tr></thead>
        <tbody>{r.notes.map((n) => <tr key={n}><td>{n}</td></tr>)}</tbody>
      </Table>
      <Notice tone="info" title="There is no universally best method">Every recommendation here is a sensible starting point, not a guarantee. Whatever you choose, use exactly the same functional, basis set and solvent model for every species in a comparison, and say in your paper what you used and why. Where a measurement exists, check your level reproduces it before you trust it on something new.</Notice>
    </>
  )
}
