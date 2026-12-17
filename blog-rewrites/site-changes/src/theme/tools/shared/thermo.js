// Ideal-gas rigid-rotor harmonic-oscillator (RRHO) thermochemistry, shared by the Gaussian, ORCA and
// Quantum ESPRESSO tools: entropy, enthalpy and Gibbs free energy from vibrational frequencies and a
// geometry, at any temperature and pressure, with Grimme's quasi-RRHO and Truhlar's raised-frequency
// corrections for the low modes that make ΔG unreliable.
//
// Checked against the standard entropies in the NIST-JANAF tables (H2O, N2, CO2, NH3, CH4 at 298.15 K,
// 1 bar) and against the thermochemistry Gaussian prints for the same molecule: tests/thermo.test.ts.
import { inertia, totalMass } from './geom.js'

// CODATA 2018.
export const KB = 1.380649e-23 // J/K
export const H_PLANCK = 6.62607015e-34 // J·s
export const C_CM = 2.99792458e10 // cm/s
export const NA = 6.02214076e23
export const R_J = 8.314462618 // J/(mol·K)
export const AMU_KG = 1.66053906660e-27
export const ANG_M = 1e-10
export const ATM_PA = 101325
export const BAR_PA = 100000
export const HARTREE_J = 4.3597447222071e-18
export const J_TO_KCAL = 1 / 4184
export const CM_TO_KCAL = 1 / 349.7550881 // 1 kcal/mol = 349.755 cm⁻¹
export const HARTREE_KCAL = 627.5094740631

/** A frequency in cm⁻¹ as its vibrational temperature Θ = hcν̃/k, in K. */
export const vibTemperature = (cm) => (H_PLANCK * C_CM * cm) / KB

/**
 * The translational contribution of an ideal gas: the Sackur–Tetrode entropy, in J/(mol·K), with the
 * energy 3/2 RT. `mass` in amu, `pressure` in Pa.
 */
export function translational(mass, T, pressure = ATM_PA) {
  const m = mass * AMU_KG
  const V = (KB * T) / pressure // volume per molecule
  const q = Math.pow((2 * Math.PI * m * KB * T) / (H_PLANCK * H_PLANCK), 1.5) * V
  return { q, S: R_J * (Math.log(q) + 1 + 1.5), E: 1.5 * R_J * T, Cv: 1.5 * R_J }
}

/**
 * The rotational contribution. `moments` in amu Å² (ascending), `sigma` the rotational symmetry
 * number. A single atom has none; a linear molecule uses its one moment.
 */
export function rotational(moments, linear, sigma, T, { atom = false } = {}) {
  if (atom) return { q: 1, S: 0, E: 0, Cv: 0 }
  const SI = (i) => i * AMU_KG * ANG_M * ANG_M // amu Å² → kg m²
  if (linear) {
    const I = SI(moments[2])
    if (!(I > 0)) return { q: 1, S: 0, E: 0, Cv: 0 }
    const theta = (H_PLANCK * H_PLANCK) / (8 * Math.PI * Math.PI * I * KB)
    const q = T / (sigma * theta)
    return { q, S: R_J * (Math.log(q) + 1), E: R_J * T, Cv: R_J }
  }
  const thetas = moments.map((i) => (H_PLANCK * H_PLANCK) / (8 * Math.PI * Math.PI * SI(i) * KB))
  const q = (Math.sqrt(Math.PI) / sigma) * Math.sqrt((T * T * T) / (thetas[0] * thetas[1] * thetas[2]))
  return { q, S: R_J * (Math.log(q) + 1.5), E: 1.5 * R_J * T, Cv: 1.5 * R_J }
}

/**
 * The vibrational contribution of the real modes (cm⁻¹). Energy includes the zero point. Returns
 * entropy per mode too, so the quasi-RRHO correction can replace the low ones.
 */
export function vibrational(freqs, T) {
  let S = 0, E = 0, zpe = 0, Cv = 0
  const perMode = []
  for (const cm of freqs) {
    if (!(cm > 0)) continue
    const theta = vibTemperature(cm)
    const x = theta / T
    const ex = Math.exp(-x)
    const sMode = R_J * ((x * ex) / (1 - ex) - Math.log(1 - ex))
    const eMode = R_J * theta * (0.5 + ex / (1 - ex))
    const cMode = R_J * x * x * ex / ((1 - ex) * (1 - ex))
    S += sMode
    E += eMode
    Cv += cMode
    zpe += 0.5 * R_J * theta
    perMode.push({ cm, theta, S: sMode, E: eMode })
  }
  return { S, E, zpe, Cv, perMode }
}

/**
 * Grimme's quasi-RRHO entropy (Chem. Eur. J. 2012, 18, 9955): each low mode's harmonic entropy is
 * mixed with the entropy of a free rotor of the same frequency, weighted by w(ν) = 1/(1+(ν₀/ν)⁴).
 * `cutoff` ν₀ in cm⁻¹ (100 is Grimme's). Returns the total entropy in J/(mol·K).
 */
export function quasiRrhoEntropy(freqs, T, cutoff = 100, { bav = 1e-44 } = {}) {
  let S = 0
  for (const cm of freqs) {
    if (!(cm > 0)) continue
    const theta = vibTemperature(cm)
    const x = theta / T
    const ex = Math.exp(-x)
    const sHarm = R_J * ((x * ex) / (1 - ex) - Math.log(1 - ex))
    // Free rotor of moment μ = h/(8π²ν), damped towards Bav so it cannot diverge as ν → 0.
    const mu = H_PLANCK / (8 * Math.PI * Math.PI * cm * C_CM)
    const muPrime = (mu * bav) / (mu + bav)
    const sRotor = R_J * (0.5 + Math.log(Math.sqrt((8 * Math.PI * Math.PI * Math.PI * muPrime * KB * T) / (H_PLANCK * H_PLANCK))))
    const w = 1 / (1 + Math.pow(cutoff / cm, 4))
    S += w * sHarm + (1 - w) * sRotor
  }
  return S
}

/** Truhlar's fix: every frequency below `cutoff` cm⁻¹ is raised to it, then ordinary RRHO. */
export const raiseLowFrequencies = (freqs, cutoff = 100) => freqs.map((f) => (f > 0 && f < cutoff ? cutoff : f))

/**
 * The full thermochemistry of one species.
 *
 * `atoms`   geometry in Å, for the mass and the moments of inertia (omit with `moments`/`mass` given)
 * `freqs`   vibrational frequencies in cm⁻¹; negative (imaginary) ones are dropped and reported
 * `T`       temperature in K, `pressure` in Pa
 * `sigma`   rotational symmetry number (2 for water, 3 for NH₃, 12 for CH₄…)
 * `mult`    spin multiplicity, for the electronic entropy R·ln(m)
 * `scale`   a frequency scaling factor applied before everything else
 * `treatment` 'rrho' | 'qrrho' (Grimme entropy) | 'truhlar' (raised frequencies)
 * `energy`  the electronic energy in Hartree, to add to the corrections
 *
 * Energies come back in both kcal/mol and Hartree, entropies in cal/(mol·K) and J/(mol·K).
 */
export function thermochemistry({
  /** @type {{el: string, x: number, y: number, z: number}[] | null} */ atoms = null,
  /** @type {number[]} */ freqs = [], T = 298.15, pressure = ATM_PA, sigma = 1, mult = 1,
  scale = 1, treatment = 'rrho', cutoff = 100, /** @type {number | null} */ energy = null, /** @type {number | null} */ mass = null, /** @type {number[] | null} */ moments = null, /** @type {boolean | null} */ linear = null,
} = {}) {
  if (!(T > 0)) throw new Error('The temperature must be above 0 K.')
  const scaled = freqs.map((f) => f * scale)
  const imaginary = scaled.filter((f) => f < 0)
  const real = scaled.filter((f) => f > 0)
  const geom = atoms && atoms.length ? inertia(atoms) : null
  const m = mass != null ? mass : atoms ? totalMass(atoms) : null
  if (!(m > 0)) throw new Error('The molecular mass is unknown: give a geometry.')
  const mom = moments || geom?.moments || [0, 0, 0]
  const isLinear = linear != null ? linear : !!geom?.linear
  const isAtom = (atoms && atoms.length === 1) || (!real.length && mom.every((x) => !x))

  const used = treatment === 'truhlar' ? raiseLowFrequencies(real, cutoff) : real
  const tr = translational(m, T, pressure)
  const rot = rotational(mom, isLinear, sigma, T, { atom: isAtom })
  const vib = vibrational(used, T)
  const Sel = R_J * Math.log(mult)
  const Svib = treatment === 'qrrho' ? quasiRrhoEntropy(used, T, cutoff) : vib.S
  const S = tr.S + rot.S + Svib + Sel

  // U = E_trans + E_rot + E_vib (zero point included); H = U + RT for an ideal gas.
  const U = tr.E + rot.E + vib.E
  const Hcorr = U + R_J * T
  const Gcorr = Hcorr - T * S
  const toKcal = (j) => (j * J_TO_KCAL) / 1000 * 1000 // J/mol → kcal/mol
  const kcal = (j) => j * J_TO_KCAL
  const hartree = (jPerMol) => jPerMol / (HARTREE_J * NA)

  const out = {
    T, pressure, sigma, mult, scale, treatment, cutoff,
    linear: isLinear, atom: isAtom, mass: m, moments: mom,
    rotationalConstantsGHz: geom?.ghz || [],
    imaginary, nFreqs: real.length,
    expectedModes: atoms ? (isAtom ? 0 : (isLinear ? 3 * atoms.length - 5 : 3 * atoms.length - 6)) : null,
    zpe: { J: vib.zpe, kcal: kcal(vib.zpe), hartree: hartree(vib.zpe) },
    entropy: {
      total: { J: S, cal: kcal(S) * 1000 },
      translational: { J: tr.S, cal: kcal(tr.S) * 1000 },
      rotational: { J: rot.S, cal: kcal(rot.S) * 1000 },
      vibrational: { J: Svib, cal: kcal(Svib) * 1000 },
      electronic: { J: Sel, cal: kcal(Sel) * 1000 },
      harmonicVibrational: { J: vib.S, cal: kcal(vib.S) * 1000 },
    },
    thermalEnergy: { J: U, kcal: kcal(U), hartree: hartree(U) },
    enthalpyCorrection: { J: Hcorr, kcal: kcal(Hcorr), hartree: hartree(Hcorr) },
    gibbsCorrection: { J: Gcorr, kcal: kcal(Gcorr), hartree: hartree(Gcorr) },
    TS: { J: T * S, kcal: kcal(T * S), hartree: hartree(T * S) },
    heatCapacity: { J: tr.Cv + rot.Cv + vib.Cv + R_J, cal: kcal(tr.Cv + rot.Cv + vib.Cv + R_J) * 1000 },
    partition: { translational: tr.q, rotational: rot.q },
  }
  if (energy != null && isFinite(energy)) {
    out.electronic = energy
    out.U = energy + hartree(U)
    out.H = energy + hartree(Hcorr)
    out.G = energy + hartree(Gcorr)
    out.zeroPoint = energy + hartree(vib.zpe)
  }
  void toKcal
  return out
}

/** Common rotational symmetry numbers, for the σ field's help. */
export const SYMMETRY_NUMBERS = [
  { sigma: 1, when: 'No symmetry (C₁), and most real molecules', examples: 'CHFClBr, most drug molecules, most transition states' },
  { sigma: 2, when: 'One C₂ axis, or a symmetric linear molecule', examples: 'H₂O, H₂, O₂, N₂, CO₂, ethene' },
  { sigma: 3, when: 'One C₃ axis', examples: 'NH₃, CHCl₃, CH₃Cl' },
  { sigma: 4, when: 'One C₄ axis, or D₂', examples: 'allene (D₂d is 4)' },
  { sigma: 6, when: 'C₆ or D₃', examples: 'ethane (staggered, D₃d), cyclohexane chair' },
  { sigma: 12, when: 'Tetrahedral (T_d) or D₆', examples: 'CH₄, benzene, CCl₄' },
  { sigma: 24, when: 'Octahedral (O_h)', examples: 'SF₆' },
]

/**
 * The free-energy change from the gas-phase standard state (1 atm) to 1 mol/L, per mole of species,
 * in kcal/mol: RT·ln(RT/P°) = RT·ln(24.46) at 298.15 K. Add Δn × this to a reaction in solution.
 */
export const standardStateCorrection = (T = 298.15) => {
  const R_KCAL = R_J * J_TO_KCAL
  return R_KCAL * T * Math.log((0.0820573660809596 * T) / 1)
}

/** The concentration correction for a given molar concentration (e.g. 55.34 M for water). */
export const concentrationCorrection = (T = 298.15, molar = 1) => standardStateCorrection(T) + R_J * J_TO_KCAL * T * Math.log(molar)
