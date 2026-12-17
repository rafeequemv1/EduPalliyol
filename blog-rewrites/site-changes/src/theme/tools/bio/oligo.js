// Oligonucleotides: the extinction coefficient of a given sequence, and the arithmetic you do when
// a tube of dried oligo arrives — how much buffer to add for a stock, how to dilute it, and what an
// A260 reading means for a short single-stranded sequence.
import { cleanSequence, tmNearestNeighbour, tmWallace, DNA_NT_MASS, RNA_NT_MASS } from './seq.js'

/**
 * Nearest-neighbour extinction coefficients at 260 nm, in L/(mol·cm), for single-stranded DNA
 * (Cantor, Warshaw and Shapiro 1970; the values IDT and every oligo supplier use).
 * The coefficient of an oligo is the sum over its dinucleotides, minus the sum over its interior
 * single bases: e = Σ e(NiNi+1) − Σ e(Ni), i from the second base to the second-last.
 */
export const NN_EXT = {
  AA: 27400, AC: 21200, AG: 25000, AT: 22800,
  CA: 21200, CC: 14600, CG: 18000, CT: 15200,
  GA: 25200, GC: 17600, GG: 21600, GT: 20000,
  TA: 23400, TC: 16200, TG: 19000, TT: 16800,
}

/** Single bases at 260 nm, in L/(mol·cm). */
export const MONO_EXT = { A: 15400, C: 7400, G: 11500, T: 8700, U: 9900 }

/** RNA dinucleotides differ a little; U replaces T. */
export const RNA_NN_EXT = {
  AA: 27400, AC: 21000, AG: 25000, AU: 24000,
  CA: 21000, CC: 14200, CG: 17800, CU: 16200,
  GA: 25200, GC: 17400, GG: 21600, GU: 21200,
  UA: 24600, UC: 17200, UG: 20000, UU: 19600,
}

/** Clean an oligo sequence: upper case, only A, C, G, T (or U for RNA). */
export function cleanOligo(text = '', { rna = false } = {}) {
  const { seq, name } = cleanSequence(text)
  const up = seq.toUpperCase()
  return { name, seq: rna ? up.replace(/T/g, 'U').replace(/[^ACGU]/g, '') : up.replace(/U/g, 'T').replace(/[^ACGT]/g, '') }
}

/**
 * The extinction coefficient of a single-stranded oligo at 260 nm, by the nearest-neighbour method.
 * @param {string} seq
 * @param {{rna?: boolean}} [opts]
 */
export function extinction(seq, { rna = false } = {}) {
  const s = String(seq).toUpperCase()
  if (!s.length) return 0
  if (s.length === 1) return MONO_EXT[s] || 0
  const nn = rna ? RNA_NN_EXT : NN_EXT
  let sum = 0
  for (let i = 0; i + 1 < s.length; i++) sum += nn[s.slice(i, i + 2)] || 0
  for (let i = 1; i < s.length - 1; i++) sum -= MONO_EXT[s[i]] || 0
  return sum
}

/** Molecular weight of a single-stranded oligo with a free 5' phosphate removed (a 5'-OH oligo). */
export function oligoMass(seq, { rna = false } = {}) {
  const s = String(seq).toUpperCase()
  const table = rna ? RNA_NT_MASS : DNA_NT_MASS
  let m = 0
  for (const c of s) m += table[c] || 0
  // Synthetic oligos come with a 5'-OH, so one phosphate (HPO3, 79.98) less than a 5'-phosphate.
  return m ? m - 61.96 : 0
}

/**
 * Everything about a tube of oligo.
 *
 * @param {string} seqIn the sequence
 * @param {{nmol?: number, rna?: boolean, stockUm?: number, workingUm?: number, workingUl?: number,
 *          a260?: number, dilution?: number, primerNm?: number, naMm?: number, mgMm?: number,
 *          dntpMm?: number}} [opts]
 */
export function oligo(seqIn, {
  nmol = 0, rna = false, stockUm = 100, workingUm = 10, workingUl = 100,
  a260 = 0, dilution = 1, primerNm = 250, naMm = 50, mgMm = 1.5, dntpMm = 0.2,
} = {}) {
  const { seq, name } = cleanOligo(seqIn, { rna })
  const n = seq.length
  if (!n) return null
  const eps = extinction(seq, { rna })
  const mw = oligoMass(seq, { rna })
  const gc = (seq.match(/[GC]/g) || []).length / n

  // Resuspension: nmol of oligo in V µL gives nmol/V mmol/L = µmol/mL, i.e. µM = nmol * 1000 / µL.
  const stockUl = stockUm > 0 ? (nmol * 1e3) / stockUm : 0
  const ngPerUlAtStock = (stockUm * 1e-6) * mw * 1e3 / 1e3 // µM × MW = µg/mL = ng/µL

  // C1V1 = C2V2 for the working dilution.
  const takeUl = stockUm > 0 ? (workingUm * workingUl) / stockUm : 0

  // A reading: concentration from Beer's law, in the units people actually use.
  const molPerL = eps > 0 ? (a260 * dilution) / eps : 0
  const fromA260 = {
    um: molPerL * 1e6,
    ngPerUl: molPerL * mw * 1e3,
    /** How much 1 OD260 unit of this oligo weighs. */
    ugPerOd: eps > 0 ? (mw / eps) * 1e3 : 0,
  }

  const tm = rna ? null : tmNearestNeighbour(seq, { primerNm, naMm, mgMm, dntpMm })
  return {
    name, seq, length: n, rna,
    gc,
    extinction: eps,
    mw,
    nmol,
    ug: (nmol * mw) / 1e3,
    stockUm, stockUl,
    ngPerUlAtStock,
    workingUm, workingUl, takeUl, dilutentUl: Math.max(0, workingUl - takeUl),
    a260, dilution, fromA260,
    tm: tm ? tm.tm : null,
    tmWallace: rna ? null : tmWallace(seq),
  }
}

/** C1V1 = C2V2, solved for whichever of the four values is left blank. */
export function dilution({ c1 = 0, v1 = 0, c2 = 0, v2 = 0 } = {}) {
  const known = [c1, v1, c2, v2].filter((x) => x > 0).length
  if (known < 3) return null
  if (!v1) return { c1, v1: (c2 * v2) / c1, c2, v2, solvedFor: 'v1' }
  if (!c1) return { c1: (c2 * v2) / v1, v1, c2, v2, solvedFor: 'c1' }
  if (!v2) return { c1, v1, c2, v2: (c1 * v1) / c2, solvedFor: 'v2' }
  return { c1, v1, c2: (c1 * v1) / v2, v2, solvedFor: 'c2' }
}

/** A master mix: per-reaction volumes scaled to n reactions with a percentage of extra. */
export function masterMix(components, reactions = 10, excessPercent = 10) {
  const factor = reactions * (1 + excessPercent / 100)
  const rows = components.map((c) => ({ ...c, total: (Number(c.perReaction) || 0) * factor }))
  return {
    reactions, excessPercent, factor,
    rows,
    perReaction: rows.reduce((s, r) => s + (Number(r.perReaction) || 0), 0),
    total: rows.reduce((s, r) => s + r.total, 0),
  }
}
