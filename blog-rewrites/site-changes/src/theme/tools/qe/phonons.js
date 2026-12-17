// Reading vibrational frequencies out of Quantum ESPRESSO output.

const FREQ = /(?:freq|omega)\s*\(\s*(\d+)\s*\)\s*=\s*(-?\d+\.?\d*(?:[eE][-+]?\d+)?)\s*\[?\s*THz\s*\]?\s*=\s*(-?\d+\.?\d*(?:[eE][-+]?\d+)?)\s*\[?\s*cm-?1\s*\]?/gi
const FREQ_CM_ONLY = /(?:freq|omega)\s*\(\s*(\d+)\s*\)\s*=\s*(-?\d+\.?\d*)\s*\[?\s*cm-?1\s*\]?/gi

/**
 * Pull the frequencies out of ph.x, dynmat.x or matdyn.x output, or out of a plain list of numbers.
 * Returns {freqs: [{mode, cm, thz}], source, nAtoms, qPoints}. Frequencies are in cm⁻¹,
 * negative meaning imaginary — which is how QE prints them.
 */
export function parsePhonons(text) {
  const t = String(text || '')
  const freqs = []
  let m
  FREQ.lastIndex = 0
  while ((m = FREQ.exec(t))) freqs.push({ mode: parseInt(m[1], 10), thz: parseFloat(m[2]), cm: parseFloat(m[3]) })
  if (!freqs.length) {
    FREQ_CM_ONLY.lastIndex = 0
    while ((m = FREQ_CM_ONLY.exec(t))) freqs.push({ mode: parseInt(m[1], 10), thz: parseFloat(m[2]) / 33.35641, cm: parseFloat(m[2]) })
  }
  let source = freqs.length ? 'qe' : ''

  if (!freqs.length) {
    // A plain list of numbers, one per line or separated by spaces/commas.
    const nums = t.trim().split(/[\s,;]+/).filter(Boolean)
    if (nums.length && nums.every((x) => /^-?\d+\.?\d*(?:[eE][-+]?\d+)?i?$/.test(x))) {
      nums.forEach((x, i) => {
        const imag = x.endsWith('i')
        const v = parseFloat(imag ? x.slice(0, -1) : x)
        freqs.push({ mode: i + 1, cm: imag ? -Math.abs(v) : v, thz: (imag ? -Math.abs(v) : v) / 33.35641 })
      })
      source = 'list'
    }
  }

  const nAt = /number of atoms\/cell\s*=\s*(\d+)/i.exec(t) || /\bnat\s*=\s*(\d+)/i.exec(t)
  const qLines = t.match(/q\s*=\s*\(?\s*-?\d/gi)
  // A ph.x run over a mesh repeats the mode numbering at every q point.
  let qPoints = 1
  if (source === 'qe') {
    let last = 0, blocks = 0
    for (const f of freqs) { if (f.mode <= last) blocks++; last = f.mode }
    qPoints = blocks + 1
  }

  return {
    freqs,
    source,
    nAtoms: nAt ? parseInt(nAt[1], 10) : null,
    qPoints,
    hasQLines: !!qLines,
  }
}

const CM_TO_K = 1.4387768775039338 // hc/kB, cm⁻¹ → K
const R = 8.314462618 // J/(mol·K)
const CM_TO_JMOL = 11.96265650 // J/mol per cm⁻¹ (hc·NA·100)

/**
 * Phonon (vibration-only) thermodynamics from a list of frequencies in cm⁻¹, per unit cell.
 * This is what matters for a solid: the rotational and translational parts of a gas do not exist.
 * Returns energies in kJ/mol of cells and entropies in J/(mol·K).
 */
export function phononThermo(cm, T, /** @type {number[] | null} */ weights = null) {
  const real = cm.filter((x) => x > 0)
  const imaginary = cm.filter((x) => x < 0)
  const w = weights && weights.length === cm.length ? cm.map((_, i) => weights[i]) : null
  const wOf = (i) => (w ? w[i] : 1)
  let totalW = 0
  cm.forEach((x, i) => { if (x > 0) totalW += wOf(i) })

  let zpe = 0, U = 0, S = 0, Cv = 0
  cm.forEach((x, i) => {
    if (!(x > 0)) return
    const g = wOf(i)
    const theta = x * CM_TO_K
    zpe += g * 0.5 * x * CM_TO_JMOL
    if (T > 0) {
      const u = theta / T
      const ex = Math.expm1(u) // e^u - 1, accurate for small u
      U += g * R * theta / ex
      S += g * R * (u / ex - Math.log1p(-Math.exp(-u)))
      const e = Math.exp(u)
      Cv += g * R * u * u * e / ((e - 1) * (e - 1))
    }
  })

  const F = zpe + U - T * S // Helmholtz vibrational free energy, J/mol
  return {
    nModes: real.length,
    imaginary,
    zpe: { J: zpe, kJ: zpe / 1000, eV: zpe / 96485.33212, cm: zpe / CM_TO_JMOL },
    thermalEnergy: { J: U, kJ: U / 1000, eV: U / 96485.33212 },
    internalEnergy: { J: zpe + U, kJ: (zpe + U) / 1000, eV: (zpe + U) / 96485.33212 },
    entropy: { J: S, cal: S / 4.184 },
    heatCapacity: { J: Cv, cal: Cv / 4.184 },
    free: { J: F, kJ: F / 1000, eV: F / 96485.33212 },
    TS: { J: T * S, kJ: (T * S) / 1000, eV: (T * S) / 96485.33212 },
    totalWeight: totalW,
  }
}

export const SAMPLE_PH = `     Program DYNMAT v.7.2 starts on 11Dec2026 at 14:02:11

     Reading Dynamical Matrix from file water.dyn
       ...Force constants read
       ...epsilon and Z* read

     Acoustic Sum Rule: || Z*(ASR) - Z*(orig)||=    0.00E+00
     Acoustic Sum Rule: ||dyn(0,0)-sum_R dyn(0,R)||=    0.19E-05

 Diagonalizing the dynamical matrix
 q = (    0.000000000   0.000000000   0.000000000 )

 **************************************************************************
     freq (    1) =      -0.161142 [THz] =      -5.375170 [cm-1]
     freq (    2) =      -0.054018 [THz] =      -1.801896 [cm-1]
     freq (    3) =       0.012755 [THz] =       0.425478 [cm-1]
     freq (    4) =       0.079241 [THz] =       2.643099 [cm-1]
     freq (    5) =       0.123610 [THz] =       4.123042 [cm-1]
     freq (    6) =       0.166992 [THz] =       5.570305 [cm-1]
     freq (    7) =      47.332185 [THz] =    1578.846321 [cm-1]
     freq (    8) =     111.260471 [THz] =    3711.065214 [cm-1]
     freq (    9) =     114.237899 [THz] =    3810.397823 [cm-1]
 **************************************************************************

     Polarizability (A^3 units)
`
