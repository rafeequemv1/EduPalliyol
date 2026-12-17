// Methods, basis sets, solvents and job types for the Gaussian input generator, with Gaussian 16
// keyword spellings and a one-line reason for each.

export const METHODS = [
  { value: 'b3lyp-d3bj', label: 'B3LYP-D3(BJ): a solid default for organic molecules', kw: 'B3LYP', disp: 'GD3BJ', dft: true, why: 'B3LYP hybrid functional with Grimme D3 dispersion and Becke–Johnson damping: reliable geometries and frequencies for organic and main-group molecules.' },
  { value: 'b3lyp', label: 'B3LYP (no dispersion)', kw: 'B3LYP', dft: true, why: 'B3LYP hybrid functional without a dispersion correction: matches older papers, but misses van der Waals interactions.' },
  { value: 'm062x', label: 'M06-2X: thermochemistry, barriers, main group', kw: 'M062X', dft: true, why: 'Minnesota hybrid meta-GGA with 54% exact exchange: good for main-group thermochemistry, kinetics and non-covalent interactions. Needs a fine grid.' },
  { value: 'wb97xd', label: 'ωB97X-D: long-range corrected, dispersion included', kw: 'wB97XD', dft: true, why: 'Range-separated hybrid with built-in dispersion: good for non-covalent interactions, charge-transfer and Rydberg excited states.' },
  { value: 'pbe0-d3bj', label: 'PBE0-D3(BJ)', kw: 'PBE1PBE', disp: 'GD3BJ', dft: true, why: 'PBE0 hybrid (PBE1PBE in Gaussian) with D3(BJ) dispersion: robust for organics and transition-metal complexes.' },
  { value: 'camb3lyp', label: 'CAM-B3LYP: excited states, charge transfer', kw: 'CAM-B3LYP', disp: 'GD3BJ', dft: true, why: 'Coulomb-attenuated B3LYP: better than B3LYP for charge-transfer excitations in TD-DFT.' },
  { value: 'tpssh', label: 'TPSSh-D3(BJ): transition-metal complexes', kw: 'TPSSh', disp: 'GD3BJ', dft: true, why: 'Meta-GGA hybrid with 10% exact exchange: often used for spin-state energetics and geometries of transition-metal complexes.' },
  { value: 'mp2', label: 'MP2', kw: 'MP2', dft: false, why: 'Second-order Møller–Plesset perturbation theory: includes dispersion naturally; use a triple-zeta basis or larger.' },
  { value: 'hf', label: 'Hartree–Fock', kw: 'HF', dft: false, why: 'Hartree–Fock: no electron correlation. Mostly a starting point or for teaching.' },
  { value: 'pm7', label: 'PM7: semi-empirical, for a quick pre-optimisation', kw: 'PM7', noBasis: true, dft: false, why: 'PM7 semi-empirical method: seconds per step, good to clean up a structure before DFT. Not for final results.' },
]

/** Basis sets for the route. `pople` and `cc` families stop at Kr: heavier atoms get an ECP basis via GenECP. */
export const BASES = [
  { value: '6-31G(d)', label: '6-31G(d): quick double-zeta', family: 'pople' },
  { value: '6-31G(d,p)', label: '6-31G(d,p): with polarisation on H', family: 'pople' },
  { value: '6-31+G(d,p)', label: '6-31+G(d,p): with diffuse functions (anions)', family: 'pople', diffuse: true },
  { value: '6-311G(d,p)', label: '6-311G(d,p): triple-zeta', family: 'pople' },
  { value: '6-311+G(d,p)', label: '6-311+G(d,p): triple-zeta, diffuse', family: 'pople', diffuse: true },
  { value: '6-311++G(2d,2p)', label: '6-311++G(2d,2p): large Pople', family: 'pople', diffuse: true },
  { value: 'Def2SVP', label: 'def2-SVP: double-zeta, all elements', family: 'def2' },
  { value: 'Def2TZVP', label: 'def2-TZVP: triple-zeta, all elements', family: 'def2' },
  { value: 'Def2TZVPP', label: 'def2-TZVPP: triple-zeta, extra polarisation', family: 'def2' },
  { value: 'cc-pVDZ', label: 'cc-pVDZ', family: 'cc' },
  { value: 'cc-pVTZ', label: 'cc-pVTZ', family: 'cc' },
  { value: 'aug-cc-pVTZ', label: 'aug-cc-pVTZ: diffuse, for anions and excited states', family: 'cc', diffuse: true },
  { value: 'LANL2DZ', label: 'LANL2DZ: ECP basis, often for metals', family: 'ecp' },
  { value: 'SDD', label: 'SDD: Stuttgart–Dresden ECP basis', family: 'ecp' },
]

/** Gaussian solvent keywords (SCRF=(…,Solvent=…)). */
export const SOLVENTS = [
  ['Water', 'Water'], ['Methanol', 'Methanol'], ['Ethanol', 'Ethanol'], ['Acetonitrile', 'Acetonitrile'], ['DiMethylSulfoxide', 'DMSO'],
  ['Chloroform', 'Chloroform'], ['DiChloroMethane', 'Dichloromethane'], ['TetraHydroFuran', 'THF'], ['Toluene', 'Toluene'], ['Benzene', 'Benzene'],
  ['Acetone', 'Acetone'], ['N,N-DiMethylFormAmide', 'DMF'], ['DiethylEther', 'Diethyl ether'], ['n-Hexane', 'n-Hexane'], ['CarbonTetraChloride', 'CCl₄'],
].map(([value, label]) => ({ value, label }))

export const JOBS = [
  { value: 'optfreq', label: 'Optimisation + frequencies (Opt Freq)' },
  { value: 'opt', label: 'Geometry optimisation (Opt)' },
  { value: 'sp', label: 'Single-point energy (SP)' },
  { value: 'freq', label: 'Frequencies only (Freq)' },
  { value: 'ts', label: 'Transition state (Opt=TS) + frequencies' },
  { value: 'scan', label: 'Relaxed scan (Opt=ModRedundant)' },
  { value: 'irc', label: 'Reaction path from a TS (IRC)' },
  { value: 'td', label: 'Excited states, UV-Vis (TD-DFT)' },
  { value: 'nmr', label: 'NMR shielding (NMR=GIAO)' },
  { value: 'stable', label: 'Wavefunction stability (Stable=Opt)' },
]

export const SCAN_TYPES = [
  { value: 'B', label: 'Bond length (2 atoms, Å)', n: 2, size: '0.1', unit: 'Å' },
  { value: 'A', label: 'Angle (3 atoms, degrees)', n: 3, size: '5.0', unit: '°' },
  { value: 'D', label: 'Dihedral (4 atoms, degrees)', n: 4, size: '10.0', unit: '°' },
]

/** Light-atom basis sets and ECP basis sets for the GenECP builder. */
export const GEN_BASES = ['6-31G(d)', '6-31G(d,p)', '6-31+G(d)', '6-31+G(d,p)', '6-311G(d,p)', '6-311+G(d,p)', '6-311++G(d,p)', '6-311+G(2d,p)', 'cc-pVDZ', 'cc-pVTZ', 'aug-cc-pVDZ', 'aug-cc-pVTZ', 'Def2SVP', 'Def2TZVP', 'LANL2DZ', 'SDD']
export const ECP_BASES = ['LANL2DZ', 'SDD']

/** Does this basis on this element bring an ECP? LANL2DZ: Na and heavier; SDD: beyond Ar. */
export const ecpOf = (basis, z) => (basis === 'LANL2DZ' && z >= 11 ? 'LANL2DZ' : basis === 'SDD' && z > 18 ? 'SDD' : null)
