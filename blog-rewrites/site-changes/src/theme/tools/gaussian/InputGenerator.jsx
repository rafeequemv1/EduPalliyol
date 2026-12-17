import { useMemo, useState } from 'react'
import { Button, Checkbox, Notice, Select, SegmentedToggle, TextField } from '@/design-system'
import { Panel, CodeOut, Num } from '../qe/parts.jsx'
import { MoleculeInput, MoleculeSummary, useChargeMult } from '../orca/parts.jsx'
import { countsOf, hill, zOf } from '../orca/lib.js'
import { writeGjf, genBlocks, elementsOf, heavy, isTM3d } from './lib.js'
import { METHODS, BASES, SOLVENTS, JOBS, SCAN_TYPES } from './methods.js'
import { useGMolecule, MOLECULE_LABEL, GAUSSIAN_BASE } from './parts.jsx'

export default function InputGenerator() {
  const m = useGMolecule('water')
  const cm = useChargeMult(m.mol)
  const [version, setVersion] = useState('g16')
  const [job, setJob] = useState('optfreq')
  const [method, setMethod] = useState('b3lyp-d3bj')
  const [basis, setBasis] = useState('6-31G(d)')
  const [heavyBasis, setHeavyBasis] = useState('LANL2DZ')
  const [tmEcp, setTmEcp] = useState(false)
  const [solv, setSolv] = useState('none')
  const [solvent, setSolvent] = useState('Water')
  const [nstates, setNstates] = useState('10')
  const [triplets, setTriplets] = useState(false)
  const [scanType, setScanType] = useState('B')
  const [scanAtoms, setScanAtoms] = useState('1 2')
  const [scanSteps, setScanSteps] = useState('10')
  const [scanSize, setScanSize] = useState('0.1')
  const [rcfc, setRcfc] = useState(true)
  const [tsChk, setTsChk] = useState('ts.chk')
  const [maxCycles, setMaxCycles] = useState('')
  const [xqc, setXqc] = useState(false)
  const [nbo, setNbo] = useState(false)
  const [extra, setExtra] = useState('')
  const [nproc, setNproc] = useState('8')
  const [mem, setMem] = useState('16')
  const [name, setName] = useState('job')
  const [title, setTitle] = useState('')

  const M = METHODS.find((x) => x.value === method)
  const B = BASES.find((x) => x.value === basis)
  const ST = SCAN_TYPES.find((x) => x.value === scanType)
  const mol = m.mol
  const els = mol ? elementsOf(mol.atoms) : []
  // Pople and cc basis sets stop at Kr: the heavy atoms (and, if asked, the 3d metals) get an ECP basis.
  const needsGen = !M.noBasis && (B.family === 'pople' || B.family === 'cc') && els.some((el) => heavy(el) || (tmEcp && isTM3d(el)))
  const gen = needsGen ? genBlocks(els, Object.fromEntries(els.map((el) => [el, heavy(el) || (tmEcp && isTM3d(el)) ? heavyBasis : basis])), Object.fromEntries(els.filter((el) => heavy(el) || (tmEcp && isTM3d(el) && zOf(el) >= 11)).map((el) => [el, heavyBasis]))) : null

  const scan = useMemo(() => {
    if (job !== 'scan') return null
    const idx = scanAtoms.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    const n = mol?.atoms.length || 0
    if (idx.length !== ST.n || idx.some((i) => !Number.isInteger(i) || i < 1 || i > n)) return { error: `Give ${ST.n} atom numbers between 1 and ${n}, for example ${[1, 2, 3, 4].slice(0, ST.n).join(' ')}.` }
    if (new Set(idx).size !== idx.length) return { error: 'The atom numbers must be different.' }
    const steps = Math.max(1, parseInt(scanSteps) || 10), size = parseFloat(scanSize) || 0.1
    return { line: `${scanType} ${idx.join(' ')} S ${steps} ${size.toFixed(scanType === 'B' ? 3 : 1)}`, steps, size }
  }, [job, scanAtoms, scanType, scanSteps, scanSize, mol, ST])

  const out = useMemo(() => {
    if (!mol) return null
    const why = []
    const level = M.noBasis ? M.kw : `${M.kw}/${gen ? gen.keyword : basis}`
    why.push([level, M.noBasis ? M.why : `${M.why} ${gen ? `${gen.keyword}: the basis set is given per element after the geometry (see below).` : `Basis set ${basis}.`}`])
    const K = []
    if (M.disp) { K.push(`EmpiricalDispersion=${M.disp}`); why.push([`EmpiricalDispersion=${M.disp}`, 'Grimme D3 dispersion with Becke–Johnson damping.']) }
    const mc = parseInt(maxCycles) > 0 ? `MaxCycles=${parseInt(maxCycles)}` : ''
    const opt = (opts) => { const o = [...opts, mc].filter(Boolean); return o.length ? `Opt=${o.length > 1 ? '(' + o.join(',') + ')' : o[0]}` : 'Opt' }
    const J = {
      sp: ['SP', 'A single-point energy at the given geometry.'],
      opt: [opt([]), 'Optimise the geometry to the nearest minimum (Berny algorithm).'],
      optfreq: [`${opt([])} Freq`, 'Optimise, then compute frequencies at the optimised geometry: no imaginary frequency confirms a minimum, and you get ZPE, enthalpy and Gibbs free energy.'],
      freq: ['Freq', 'Harmonic frequencies, IR intensities and thermochemistry. Use the same method and basis as the optimisation.'],
      ts: [`${opt(['TS', 'CalcFC', 'NoEigenTest'])} Freq`, 'Search for a transition state: CalcFC computes the force constants first, NoEigenTest keeps going if the start has the wrong curvature. Freq must then show one imaginary frequency.'],
      scan: [opt(['ModRedundant']), 'A relaxed scan: the coordinate below is stepped and everything else is optimised at each point.'],
      irc: [rcfc ? 'IRC=(RCFC,MaxPoints=20,StepSize=10)' : 'IRC=(CalcFC,MaxPoints=20,StepSize=10)', rcfc ? 'Follow the reaction path from the TS in both directions, reading the force constants from the TS frequency checkpoint (%oldchk).' : 'Follow the reaction path from the TS in both directions, computing force constants first.'],
      td: [`TD=(NStates=${Math.max(1, parseInt(nstates) || 10)}${triplets ? ',50-50' : ''})`, `TD-DFT: the lowest ${Math.max(1, parseInt(nstates) || 10)} excited states${triplets ? ', singlets and triplets (50-50)' : ''}, with energies, wavelengths and oscillator strengths for a UV-Vis spectrum.`],
      nmr: ['NMR=GIAO', 'NMR shielding tensors with gauge-including atomic orbitals. Subtract from a reference (for example TMS at the same level) to get chemical shifts.'],
      stable: ['Stable=Opt', 'Test whether the SCF wavefunction is stable and re-optimise it if not: important for open-shell and stretched systems.'],
    }[job]
    K.push(J[0]); why.push(J)
    if (solv !== 'none') { const s = `SCRF=(${solv === 'smd' ? 'SMD' : 'PCM'},Solvent=${solvent})`; K.push(s); why.push([s, solv === 'smd' ? 'SMD implicit solvent: recommended for solvation free energies.' : 'IEF-PCM implicit solvent (electrostatics).']) }
    if (version === 'g09' && M.dft) { K.push('Int=UltraFine'); why.push(['Int=UltraFine', 'A finer DFT grid (the default in Gaussian 16, not in Gaussian 09): needed for reliable frequencies, especially with M06-2X.']) }
    if (xqc) { K.push('SCF=XQC'); why.push(['SCF=XQC', 'Switch to the quadratically convergent SCF if the normal one fails.']) }
    if (nbo) { K.push('Pop=NBO'); why.push(['Pop=NBO', 'Natural bond orbital analysis: natural charges, bond orders, donor–acceptor interactions.']) }
    if (extra.trim()) K.push(extra.trim())
    const route = `#P ${level} ${K.join(' ')}`
    why.unshift(['#P', 'Print more output (useful for troubleshooting).'])
    const sections = []
    if (scan?.line) { sections.push(scan.line); why.push([scan.line, `Scan ${ST.label.split(' (')[0].toLowerCase()} ${scanAtoms.trim()} in ${scan.steps} steps of ${scan.size} ${ST.unit} (${scan.steps + 1} points).`]) }
    if (gen) { sections.push(gen.basis); if (gen.ecp) sections.push(gen.ecp) }
    const chk = `${name.trim() || 'job'}.chk`
    const t = title.trim() || `${hill(countsOf(mol.atoms))} ${JOBS.find((j) => j.value === job).label.split(' (')[0]} ${M.kw}/${M.noBasis ? '' : basis}`.trim()
    const text = writeGjf({ oldchk: job === 'irc' && rcfc ? tsChk.trim() || 'ts.chk' : null, chk, mem: `${Math.max(1, parseFloat(mem) || 4)}GB`, nproc: Math.max(1, parseInt(nproc) || 1), route, title: t, charge: cm.charge, mult: cm.mult, atoms: mol.atoms, sections })
    return { text, why, route, file: `${name.trim() || 'job'}.gjf` }
  }, [mol, cm.charge, cm.mult, M, basis, gen, job, maxCycles, rcfc, nstates, triplets, solv, solvent, version, xqc, nbo, extra, scan, ST, scanAtoms, name, title, mem, nproc, tsChk])

  const notes = []
  if (mol) {
    const hv = els.filter(heavy)
    if (gen) notes.push(`${els.filter((el) => heavy(el) || (tmEcp && isTM3d(el))).join(', ')}: ${basis} does not cover ${hv.length ? 'elements beyond Kr' : 'these as you asked'}, so they get ${heavyBasis} with its effective core potential (GenECP). The block is written after the geometry.`)
    if (hv.length && (B.family === 'def2' || B.family === 'ecp')) notes.push(`${hv.join(', ')}: ${basis} adds its effective core potential (ECP) for these automatically. No GenECP needed.`)
    if (els.some(isTM3d)) notes.push('Transition metal: try more than one spin state (multiplicity) and compare their energies. If the SCF struggles, tick SCF=XQC.')
    if (cm.charge < 0 && !B.diffuse && !M.noBasis && B.family !== 'def2') notes.push('Anion: diffuse functions help a lot. Try 6-31+G(d,p), 6-311+G(d,p) or aug-cc-pVTZ.')
    if (method === 'b3lyp') notes.push('Plain B3LYP misses dispersion. Most journals now expect B3LYP-D3(BJ) or another dispersion-corrected functional.')
    if (version === 'g09' && M.disp) notes.push('EmpiricalDispersion=GD3BJ needs Gaussian 09 revision D.01 or newer.')
    if (job === 'irc') notes.push('Use the optimised transition-state geometry, and the same method, basis set and solvent as the TS search.')
    if (job === 'ts') notes.push('A transition-state search needs a good starting structure: take the highest point of a relaxed scan, or use QST2/QST3 with the reactant and product.')
    if (job === 'td' && method === 'b3lyp-d3bj') notes.push('For charge-transfer or Rydberg excitations, CAM-B3LYP or ωB97X-D give better TD-DFT energies than B3LYP.')
    if (M.noBasis && solv === 'smd') notes.push('SMD is parametrised for DFT and HF. With PM7 use PCM, or optimise in the gas phase.')
  }

  return (
    <>
      <Panel title="1. Molecule">
        <MoleculeInput state={m} label={MOLECULE_LABEL} />
        {mol && <MoleculeSummary mol={mol} charge={cm.charge} />}
        {mol && cm.fields}
        {cm.warning}
        <p className="qt-hint">Draw a molecule in MolDraw or Avogadro and paste its XYZ, or paste a Gaussian log to start from its last geometry.</p>
      </Panel>
      <Panel title="2. Calculation">
        <div className="qt-row">
          <Select label="Job" value={job} onValueChange={setJob} options={JOBS} />
          <Select label="Method" value={method} onValueChange={setMethod} options={METHODS.map((x) => ({ value: x.value, label: x.label }))} />
          {!M.noBasis && <Select label="Basis set" value={basis} onValueChange={setBasis} options={BASES.map((b) => ({ value: b.value, label: b.label }))} />}
          <div><SegmentedToggle label="Version" options={[{ value: 'g16', label: 'Gaussian 16' }, { value: 'g09', label: 'Gaussian 09' }]} value={version} onChange={setVersion} /></div>
        </div>
        {!M.noBasis && (B.family === 'pople' || B.family === 'cc') && (els.some(heavy) || els.some(isTM3d)) && (
          <div className="qt-row">
            <Select label="Basis for heavy atoms (GenECP)" value={heavyBasis} onValueChange={setHeavyBasis} options={[{ value: 'LANL2DZ', label: 'LANL2DZ (with its ECP)' }, { value: 'SDD', label: 'SDD (Stuttgart–Dresden ECP)' }]} />
            {els.some(isTM3d) && <Checkbox label="Also use it for the 3d transition metals (Sc–Zn)" description="Common for Fe, Co, Ni, Cu complexes with Pople basis sets." checked={tmEcp} onChange={(e) => setTmEcp(e.target.checked)} />}
          </div>
        )}
        <div className="qt-row">
          <Select label="Solvent model" value={solv} onValueChange={setSolv} options={[{ value: 'none', label: 'None (gas phase)' }, { value: 'smd', label: 'SMD (for solvation free energies)' }, { value: 'pcm', label: 'IEF-PCM' }]} />
          {solv !== 'none' && <Select label="Solvent" value={solvent} onValueChange={setSolvent} options={SOLVENTS} />}
          {job === 'td' && <Num label="Excited states (NStates)" value={nstates} onChange={setNstates} min="1" step="1" />}
          {['opt', 'optfreq', 'ts', 'scan'].includes(job) && <Num label="Max optimisation steps" optional value={maxCycles} onChange={setMaxCycles} min="1" step="1" hint="Empty = Gaussian's default" />}
        </div>
        {job === 'td' && <Checkbox label="Singlets and triplets (50-50)" checked={triplets} onChange={(e) => setTriplets(e.target.checked)} />}
        {job === 'scan' && (
          <div className="qt-row">
            <Select label="Scan coordinate" value={scanType} onValueChange={(v) => { setScanType(v); const t = SCAN_TYPES.find((x) => x.value === v); setScanSize(t.size); setScanAtoms([1, 2, 3, 4].slice(0, t.n).join(' ')) }} options={SCAN_TYPES.map((s) => ({ value: s.value, label: s.label }))} />
            <TextField label="Atom numbers" value={scanAtoms} onChange={(e) => setScanAtoms(e.target.value)} error={scan?.error} hint="In the order of the geometry, from 1" />
            <Num label="Steps" value={scanSteps} onChange={setScanSteps} min="1" step="1" />
            <Num label={`Step size (${ST.unit})`} value={scanSize} onChange={setScanSize} />
          </div>
        )}
        {job === 'irc' && (
          <div className="qt-row">
            <Checkbox label="Read force constants from the TS frequency checkpoint (RCFC)" description="Saves recomputing the Hessian. Needs the .chk of the TS Freq job." checked={rcfc} onChange={(e) => setRcfc(e.target.checked)} />
            {rcfc && <TextField label="TS checkpoint (%oldchk)" value={tsChk} onChange={(e) => setTsChk(e.target.value.trim())} spellCheck={false} inputClassName="qt-mono" />}
          </div>
        )}
        <Checkbox label="Help the SCF converge (SCF=XQC)" description="For transition metals, radicals and difficult cases." checked={xqc} onChange={(e) => setXqc(e.target.checked)} />
        <Checkbox label="NBO analysis (Pop=NBO)" checked={nbo} onChange={(e) => setNbo(e.target.checked)} />
        <TextField label="Extra keywords" optional value={extra} onChange={(e) => setExtra(e.target.value)} spellCheck={false} inputClassName="qt-mono" placeholder="Opt=Tight Freq=NoRaman Symmetry=None" />
      </Panel>
      <Panel title="3. Resources and file names">
        <div className="qt-row is-tight">
          <Num label="Cores (%nprocshared)" value={nproc} onChange={setNproc} min="1" step="1" />
          <Num label="Memory, GB (%mem)" value={mem} onChange={setMem} min="1" step="1" hint="Total for the job, 10–20% below what you ask the scheduler for" />
          <TextField label="File name" value={name} onChange={(e) => setName(e.target.value.replace(/[^\w.-]+/g, '_'))} hint="For the .gjf and the .chk" />
          <TextField label="Title" optional value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
      </Panel>
      {notes.map((n) => <Notice key={n} tone="info">{n}</Notice>)}
      {out && <CodeOut title="Gaussian input (.gjf)" text={out.text} filename={out.file} note={<>Run it with <code className="qt-inline-code">{version} {out.file}</code> (or <code className="qt-inline-code">{version} &lt; {out.file} &gt; {out.file.replace(/\.gjf$/, '.log')}</code>). The blank line at the end is needed. On a cluster, the <a href={`${GAUSSIAN_BASE}/job-script-generator`}>job script generator</a> writes the submission script.</>} />}
      {out && (
        <Panel title="What each part does">
          <ul className="qt-why">{out.why.map((w) => <li key={w[0]}><code className="qt-inline-code">{w[0]}</code> {w[1]}</li>)}</ul>
          {gen && <p className="qt-hint">Want a different basis per element? The <a href={`${GAUSSIAN_BASE}/genecp-basis-set-builder`}>GenECP builder</a> lets you choose each one.</p>}
          <div className="qt-actions"><Button size="sm" variant="secondary" href={`${GAUSSIAN_BASE}/error-termination-explainer`}>If the job fails: error explainer</Button></div>
        </Panel>
      )}
    </>
  )
}
