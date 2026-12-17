// Writing one molecule as an input for another program, and the keyword table behind the method
// equivalence tool: the same calculation said in Gaussian, ORCA and Quantum ESPRESSO.
import { BY_SYMBOL } from '../qe/elements.js'

const f = (x, w = 14, p = 8) => x.toFixed(p).padStart(w)

export const PROGRAMS = [
  { key: 'gaussian', name: 'Gaussian', ext: 'gjf', note: 'Gaussian 16 and 09 read the same .gjf.' },
  { key: 'orca', name: 'ORCA', ext: 'inp', note: 'ORCA 5 and 6.' },
  { key: 'qe', name: 'Quantum ESPRESSO', ext: 'in', note: 'pw.x, with the molecule in a box.' },
  { key: 'xyz', name: 'XYZ', ext: 'xyz', note: 'Plain coordinates, read by almost everything.' },
  { key: 'nwchem', name: 'NWChem', ext: 'nw', note: 'Free and open source.' },
  { key: 'psi4', name: 'Psi4', ext: 'in', note: 'Free, Python-driven.' },
]

export function toXyz(atoms, comment = 'Converted by Scidart Academy') {
  return `${atoms.length}\n${comment}\n${atoms.map((a) => `${a.el.padEnd(3)}${f(a.x)}${f(a.y)}${f(a.z)}`).join('\n')}\n`
}

export function toGaussianInput(atoms, { charge = 0, mult = 1, route = '#P B3LYP/6-31G(d) Opt Freq', title = 'Converted by Scidart Academy', nproc = 8, mem = '16GB', chk = 'job.chk' } = {}) {
  const head = [nproc && `%NProcShared=${nproc}`, mem && `%Mem=${mem}`, chk && `%Chk=${chk}`].filter(Boolean)
  return `${head.join('\n')}\n${route}\n\n${title}\n\n${charge} ${mult}\n${atoms.map((a) => ` ${a.el.padEnd(2)}${f(a.x)}${f(a.y)}${f(a.z)}`).join('\n')}\n\n`
}

export function toOrcaInput(atoms, { charge = 0, mult = 1, keywords = '! B3LYP def2-SVP D3BJ Opt Freq', nprocs = 8, maxcore = 3000 } = {}) {
  const line = keywords.trim().startsWith('!') ? keywords.trim() : '! ' + keywords.trim()
  return `${line}\n%pal nprocs ${nprocs} end\n%maxcore ${maxcore}\n\n* xyz ${charge} ${mult}\n${atoms.map((a) => `  ${a.el.padEnd(3)}${f(a.x)}${f(a.y)}${f(a.z)}`).join('\n')}\n*\n`
}

/**
 * pw.x for an isolated molecule: a cubic box with `vacuum` Å between the molecule and the edge,
 * Γ-point only, positions in Å. Pseudopotential file names come from the SSSP tables.
 */
export function toQeInput(atoms, { charge = 0, vacuum = 8, calculation = 'relax', prefix = 'mol', mode = 'efficiency' } = {}) {
  const xs = atoms.map((a) => a.x), ys = atoms.map((a) => a.y), zs = atoms.map((a) => a.z)
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), Math.max(...zs) - Math.min(...zs))
  const a0 = Math.max(span + 2 * vacuum, 8)
  const els = [...new Set(atoms.map((a) => a.el))]
  let ecutwfc = 40, ecutrho = 320
  for (const s of els) { const p = BY_SYMBOL[s]?.[mode] || BY_SYMBOL[s]?.efficiency; if (p) { ecutwfc = Math.max(ecutwfc, p.ecutwfc); ecutrho = Math.max(ecutrho, p.ecutrho) } }
  const species = els.map((s) => {
    const e = BY_SYMBOL[s]
    const p = e?.[mode] || e?.efficiency
    return `${s.padEnd(4)}${(e?.mass || 1).toFixed(4).padStart(10)}  ${p ? p.file : s + '.UPF'}`
  }).join('\n')
  // The molecule is put in the middle of the box.
  const mid = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2]
  const pos = atoms.map((a) => `${a.el.padEnd(4)}${f(a.x - mid[0] + a0 / 2)}${f(a.y - mid[1] + a0 / 2)}${f(a.z - mid[2] + a0 / 2)}`).join('\n')
  return `&CONTROL
  calculation = '${calculation}'
  prefix = '${prefix}'
  outdir = './out'
  pseudo_dir = './pseudo'
  tprnfor = .true.
  tstress = .false.
/
&SYSTEM
  ibrav = 1
  a = ${a0.toFixed(4)}
  nat = ${atoms.length}
  ntyp = ${els.length}
  ecutwfc = ${ecutwfc}
  ecutrho = ${ecutrho}
  occupations = 'smearing'
  smearing = 'gaussian'
  degauss = 0.005${charge ? `\n  tot_charge = ${charge}` : ''}
  assume_isolated = 'martyna-tuckerman'
/
&ELECTRONS
  conv_thr = 1.0d-8
  mixing_beta = 0.3
/
&IONS
  ion_dynamics = 'bfgs'
/
ATOMIC_SPECIES
${species}
ATOMIC_POSITIONS angstrom
${pos}
K_POINTS gamma
`
}

export function toNwchemInput(atoms, { charge = 0, mult = 1, basis = '6-31G*', xc = 'b3lyp', task = 'optimize' } = {}) {
  return `echo
title "Converted by Scidart Academy"
charge ${charge}

geometry units angstroms
${atoms.map((a) => `  ${a.el.padEnd(3)}${f(a.x)}${f(a.y)}${f(a.z)}`).join('\n')}
end

basis
  * library ${basis}
end

dft
  xc ${xc}
  mult ${mult}
end

task dft ${task}
`
}

export function toPsi4Input(atoms, { charge = 0, mult = 1, method = 'b3lyp', basis = '6-31G(d)', task = 'optimize' } = {}) {
  return `memory 16 GB

molecule {
${charge} ${mult}
${atoms.map((a) => `  ${a.el.padEnd(3)}${f(a.x)}${f(a.y)}${f(a.z)}`).join('\n')}
}

set basis ${basis}
${task}('${method}')
`
}

/** Writes `atoms` for one program. `opts` is passed to that program's writer. */
export function writeFor(program, atoms, opts = {}) {
  switch (program) {
    case 'gaussian': return toGaussianInput(atoms, opts)
    case 'orca': return toOrcaInput(atoms, opts)
    case 'qe': return toQeInput(atoms, opts)
    case 'nwchem': return toNwchemInput(atoms, opts)
    case 'psi4': return toPsi4Input(atoms, opts)
    default: return toXyz(atoms, opts.comment)
  }
}

// ---------------------------------------------------------------- the equivalence table

/**
 * The same thing said in each program. `note` warns where the two are not quite the same thing —
 * which matters more than the spelling.
 */
export const EQUIVALENCE = [
  {
    group: 'Job type',
    rows: [
      { what: 'Single-point energy', gaussian: '#P method/basis (no job keyword)', orca: '! method basis SP', qe: "calculation = 'scf'" },
      { what: 'Geometry optimisation', gaussian: 'Opt', orca: 'Opt', qe: "calculation = 'relax'" },
      { what: 'Optimisation with the cell', gaussian: 'Opt (periodic PBC)', orca: 'OptCell (with %pal, ORCA 6)', qe: "calculation = 'vc-relax'", note: 'Molecular Gaussian and ORCA jobs have no cell; this is a solid-state job.' },
      { what: 'Frequencies', gaussian: 'Freq', orca: 'Freq (or NumFreq)', qe: 'ph.x, a separate run', note: 'Quantum ESPRESSO does phonons in ph.x after an scf run, not in pw.x.' },
      { what: 'Transition state', gaussian: 'Opt=(TS,CalcFC,NoEigenTest)', orca: 'OptTS with %geom Calc_Hess true end', qe: 'NEB (neb.x) or a constrained scan', note: 'Quantum ESPRESSO has no eigenvector-following TS search; use NEB.' },
      { what: 'IRC', gaussian: 'IRC=(CalcFC,MaxPoints=50)', orca: 'IRC', qe: 'NEB path', note: '' },
      { what: 'Relaxed scan', gaussian: 'Opt=ModRedundant with "B 1 2 S 10 0.1"', orca: '%geom Scan B 0 1 = 1.4, 2.4, 11 end end', qe: 'A loop of relax runs', note: 'ORCA counts atoms from 0, Gaussian from 1.' },
      { what: 'Excited states (TD-DFT)', gaussian: 'TD(NStates=10)', orca: '%tddft NRoots 10 end', qe: 'turbo_lanczos.x (turboTDDFT)', note: '' },
      { what: 'NMR shieldings', gaussian: 'NMR', orca: '! NMR (ORCA 6) or %eprnmr', qe: 'gipaw.x', note: '' },
    ],
  },
  {
    group: 'Method',
    rows: [
      { what: 'B3LYP', gaussian: 'B3LYP', orca: 'B3LYP', qe: 'input_dft = \'b3lyp\'', note: 'Gaussian\u2019s B3LYP uses VWN3 and ORCA\u2019s uses VWN5 by default: energies differ a little. ORCA\u2019s "B3LYP/G" matches Gaussian.' },
      { what: 'PBE', gaussian: 'PBEPBE', orca: 'PBE', qe: 'The pseudopotential\u2019s functional (usually PBE)' },
      { what: 'PBE0', gaussian: 'PBE1PBE', orca: 'PBE0', qe: 'input_dft = \'pbe0\'' },
      { what: 'M06-2X', gaussian: 'M062X', orca: 'M062X', qe: 'Not available', note: '' },
      { what: 'ωB97X-D', gaussian: 'wB97XD', orca: 'wB97X-D3', qe: 'Not available', note: 'Gaussian\u2019s wB97XD uses D2 damping; ORCA\u2019s wB97X-D3 uses D3. They are not the same functional.' },
      { what: 'MP2', gaussian: 'MP2', orca: 'RI-MP2 with an /C auxiliary basis', qe: 'Not available' },
      { what: 'CCSD(T)', gaussian: 'CCSD(T)', orca: 'DLPNO-CCSD(T) with /C', qe: 'Not available', note: 'DLPNO is an approximation to canonical CCSD(T); say so in your methods.' },
      { what: 'Hartree–Fock', gaussian: 'HF', orca: 'HF', qe: 'input_dft = \'hf\'' },
    ],
  },
  {
    group: 'Dispersion',
    rows: [
      { what: 'D3 with Becke–Johnson damping', gaussian: 'EmpiricalDispersion=GD3BJ', orca: 'D3BJ (or D4)', qe: 'vdw_corr = \'grimme-d3\'' },
      { what: 'D3 zero damping', gaussian: 'EmpiricalDispersion=GD3', orca: 'D3ZERO', qe: 'vdw_corr = \'grimme-d3\'' },
      { what: 'D4', gaussian: 'Not built in', orca: 'D4', qe: 'Not built in' },
    ],
  },
  {
    group: 'Basis set',
    rows: [
      { what: 'def2-SVP', gaussian: 'def2SVP', orca: 'def2-SVP', qe: 'Plane waves: a cutoff, not a basis set', note: 'Gaussian writes def2 bases without the hyphen.' },
      { what: 'def2-TZVP', gaussian: 'def2TZVP', orca: 'def2-TZVP', qe: 'ecutwfc / ecutrho' },
      { what: '6-31G(d)', gaussian: '6-31G(d)', orca: '6-31G(d)', qe: '—' },
      { what: 'Effective core potential', gaussian: 'Gen/GenECP block, or LANL2DZ', orca: 'def2-SVP (its ECP is automatic beyond Kr)', qe: 'The pseudopotential file' },
      { what: 'Auxiliary (RI) basis', gaussian: 'Not needed (no RI by default)', orca: 'def2/J, and /C for correlation', qe: '—' },
    ],
  },
  {
    group: 'Solvent',
    rows: [
      { what: 'Implicit solvent (PCM)', gaussian: 'SCRF=(PCM,Solvent=Water)', orca: '! CPCM(Water)', qe: 'Environ module', note: '' },
      { what: 'SMD', gaussian: 'SCRF=(SMD,Solvent=Water)', orca: '! SMD(Water) (ORCA 5+)', qe: 'Not available', note: 'SMD is the usual choice for solvation free energies.' },
    ],
  },
  {
    group: 'Resources',
    rows: [
      { what: 'Cores', gaussian: '%NProcShared=8', orca: '%pal nprocs 8 end', qe: 'mpirun -np 8 pw.x' },
      { what: 'Memory', gaussian: '%Mem=16GB (total)', orca: '%maxcore 3000 (per core, MB)', qe: 'Set by the machine', note: 'This is the single most common mix-up: Gaussian\u2019s is the total, ORCA\u2019s is per core.' },
      { what: 'Restart from old orbitals', gaussian: '%OldChk=old.chk with Guess=Read', orca: '! MORead with %moinp "old.gbw"', qe: "startingwfc = 'file'" },
      { what: 'Tighter optimisation', gaussian: 'Opt=Tight', orca: '! TightOpt', qe: 'forc_conv_thr, etot_conv_thr' },
    ],
  },
]
