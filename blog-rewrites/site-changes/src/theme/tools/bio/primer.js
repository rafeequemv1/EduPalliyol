// PCR primer design: pick a forward and reverse primer for a template, score the candidates on the
// rules everyone uses (length, GC, Tm, a GC clamp, no long runs, no stable hairpin or dimer), and
// report the amplicon. The melting temperatures come from the same nearest-neighbour engine as the
// Tm calculator (seq.js), so the two pages always agree.
import { cleanSequence, reverseComplement, tmNearestNeighbour, NN, NN_INIT } from './seq.js'

/** Clean a template: upper case, A/C/G/T only. */
export function cleanTemplate(text = '') {
  const { seq, name } = cleanSequence(text)
  return { name, seq: seq.toUpperCase().replace(/U/g, 'T').replace(/[^ACGT]/g, '') }
}

const comp = { A: 'T', C: 'G', G: 'C', T: 'A' }

/**
 * How stably two sequences stick together when one is slid along the other, in kcal/mol of ΔG at
 * 37 °C. Both are given 5' to 3'; the second is laid underneath antiparallel, the way the two
 * strands of a duplex actually meet. Only runs of complementary bases contribute, which is what
 * makes a dimer or a hairpin a problem; the most negative ΔG found is returned, with the alignment
 * that gives it (its bottom line reads 3' to 5').
 */
export function worstDuplex(a, b) {
  let best = { dg: 0, offset: 0, a: '', b: '', pairs: 0 }
  const A = String(a).toUpperCase()
  const B = String(b).toUpperCase().split('').reverse().join('')
  for (let off = -(B.length - 1); off < A.length; off++) {
    let dg = 0, pairs = 0, run = []
    let topLine = '', botLine = ''
    for (let i = 0; i < A.length; i++) {
      const j = i - off
      const x = A[i], y = B[j]
      const paired = y !== undefined && comp[x] === y
      topLine += x
      botLine += y === undefined ? ' ' : (paired ? y : y.toLowerCase())
      if (paired) run.push(i)
      else { dg += runEnergy(A, run); pairs = Math.max(pairs, run.length); run = [] }
    }
    dg += runEnergy(A, run)
    pairs = Math.max(pairs, run.length)
    if (dg < best.dg) best = { dg, offset: off, a: topLine, b: botLine, pairs }
  }
  return best
}

/** The ΔG37 of one run of consecutive base pairs, from the unified nearest-neighbour parameters. */
function runEnergy(seq, idx) {
  if (idx.length < 2) return 0
  let dh = 0, ds = 0
  for (let k = 0; k + 1 < idx.length; k++) {
    if (idx[k + 1] !== idx[k] + 1) continue
    const step = seq.slice(idx[k], idx[k] + 2)
    const p = NN[step]
    if (p) { dh += p[0]; ds += p[1] }
  }
  const init = NN_INIT[seq[idx[0]] === 'G' || seq[idx[0]] === 'C' ? 'GC' : 'AT']
  const end = NN_INIT[seq[idx[idx.length - 1]] === 'G' || seq[idx[idx.length - 1]] === 'C' ? 'GC' : 'AT']
  dh += init[0] + end[0]
  ds += init[1] + end[1]
  // ΔG = ΔH − TΔS at 37 °C, with ΔH in kcal/mol and ΔS in cal/(mol·K).
  return dh - (310.15 * ds) / 1000
}

/** A primer folding back on itself. */
export function hairpin(seq) {
  const s = String(seq).toUpperCase()
  let best = { dg: 0, stem: 0, loop: 0, at: -1 }
  for (let i = 3; i < s.length - 3; i++) {
    for (let loop = 3; loop <= 8 && i + loop < s.length; loop++) {
      const left = s.slice(0, i)
      const right = s.slice(i + loop)
      let stem = 0
      while (stem < left.length && stem < right.length
        && comp[left[left.length - 1 - stem]] === right[stem]) stem++
      if (stem >= 3) {
        const idx = []
        for (let k = 0; k < stem; k++) idx.push(left.length - 1 - k)
        idx.reverse()
        const dg = runEnergy(s, idx) + 3.5 // a loop costs energy; this is the usual rough penalty
        if (dg < best.dg || best.at === -1) {
          if (dg < 0 && dg < best.dg) best = { dg, stem, loop, at: i }
        }
      }
    }
  }
  return best.at === -1 ? { dg: 0, stem: 0, loop: 0, at: -1 } : best
}

/** Everything about one candidate primer. */
export function primerStats(seq, { naMm = 50, mgMm = 1.5, dntpMm = 0.2, primerNm = 250 } = {}) {
  const s = String(seq).toUpperCase()
  const n = s.length
  const gc = n ? (s.match(/[GC]/g) || []).length / n : 0
  const tm = tmNearestNeighbour(s, { naMm, mgMm, dntpMm, primerNm })
  const last5 = s.slice(-5)
  const gcClamp = (last5.match(/[GC]/g) || []).length
  const run = longestRun(s)
  const self = worstDuplex(s, s)
  const hp = hairpin(s)
  const threePrimeSelf = worstDuplex(s.slice(-5), s)
  return {
    seq: s, length: n, gc, tm: tm.tm, dh: tm.dh, ds: tm.ds,
    gcClamp,
    endsInGC: /[GC]$/.test(s),
    longestRun: run,
    selfDimer: self.dg, selfDimerView: self,
    hairpin: hp.dg, hairpinView: hp,
    threePrimeDimer: threePrimeSelf.dg,
  }
}

function longestRun(s) {
  let best = 0, run = 0, last = ''
  for (const c of s) { run = c === last ? run + 1 : 1; last = c; if (run > best) best = run }
  return best
}

/** The warnings a primer earns, in plain words. */
export function primerWarnings(p, { tmMin = 55, tmMax = 65, gcMin = 0.4, gcMax = 0.6 } = {}) {
  const out = []
  if (p.tm < tmMin) out.push(`Tm ${p.tm.toFixed(1)} °C is below ${tmMin} °C`)
  if (p.tm > tmMax) out.push(`Tm ${p.tm.toFixed(1)} °C is above ${tmMax} °C`)
  if (p.gc < gcMin) out.push(`GC ${(p.gc * 100).toFixed(0)}% is below ${gcMin * 100}%`)
  if (p.gc > gcMax) out.push(`GC ${(p.gc * 100).toFixed(0)}% is above ${gcMax * 100}%`)
  if (!p.endsInGC) out.push('No G or C at the 3′ end (no GC clamp)')
  if (p.gcClamp > 3) out.push('More than three G or C in the last five bases, which can prime non-specifically')
  if (p.longestRun >= 4) out.push(`A run of ${p.longestRun} identical bases`)
  if (p.selfDimer <= -9) out.push(`Self-dimer at ΔG ${p.selfDimer.toFixed(1)} kcal/mol`)
  if (p.hairpin <= -3) out.push(`Hairpin at ΔG ${p.hairpin.toFixed(1)} kcal/mol`)
  if (p.threePrimeDimer <= -5) out.push(`The 3′ end pairs with the primer itself at ΔG ${p.threePrimeDimer.toFixed(1)} kcal/mol`)
  return out
}

/** A score out of 100: how close a primer is to the ideal, before pairing. */
export function primerScore(p, { tmOpt = 60, gcOpt = 0.5 } = {}) {
  let s = 100
  s -= Math.abs(p.tm - tmOpt) * 3
  s -= Math.abs(p.gc - gcOpt) * 100
  if (!p.endsInGC) s -= 8
  if (p.gcClamp > 3) s -= 6
  if (p.longestRun >= 4) s -= (p.longestRun - 3) * 6
  s += Math.min(0, p.selfDimer + 6) * 2
  s += Math.min(0, p.hairpin + 2) * 2
  s += Math.min(0, p.threePrimeDimer + 4) * 3
  return Math.max(0, Math.min(100, s))
}

/**
 * Design primer pairs for a template.
 *
 * The forward primer is taken from a window at the 5' end of the region to amplify and the reverse
 * from a window at its 3' end, every allowed length at every allowed start is scored, and the best
 * pairs are returned — a pair being penalised for a Tm difference and for cross-dimers.
 *
 * @param {string} templateIn
 * @param {{start?: number, end?: number, minLength?: number, maxLength?: number, tmMin?: number,
 *          tmMax?: number, tmOpt?: number, gcMin?: number, gcMax?: number, window?: number,
 *          naMm?: number, mgMm?: number, dntpMm?: number, primerNm?: number, pairs?: number,
 *          fwdTail?: string, revTail?: string}} [opts]
 */
export function designPrimers(templateIn, {
  start = 1, end = 0, minLength = 18, maxLength = 25,
  tmMin = 55, tmMax = 65, tmOpt = 60, gcMin = 0.4, gcMax = 0.6, window = 40,
  naMm = 50, mgMm = 1.5, dntpMm = 0.2, primerNm = 250, pairs = 5,
  fwdTail = '', revTail = '',
} = {}) {
  const { seq: template, name } = cleanTemplate(templateIn)
  const n = template.length
  if (n < minLength * 2) return { template, name, length: n, forward: [], reverse: [], pairs: [], error: 'The template is too short to design a pair.' }
  const from = Math.max(0, Math.min(n - 1, (start || 1) - 1))
  const to = Math.max(from + 1, Math.min(n, end || n))
  const salts = { naMm, mgMm, dntpMm, primerNm }

  /** @type {any[]} */
  const fwd = []
  for (let s = from; s < Math.min(from + window, to - minLength); s++) {
    for (let L = minLength; L <= maxLength && s + L <= to; L++) {
      const p = primerStats(template.slice(s, s + L), salts)
      if (p.tm < tmMin - 5 || p.tm > tmMax + 5) continue
      if (p.gc < gcMin - 0.1 || p.gc > gcMax + 0.1) continue
      fwd.push({ ...p, start: s + 1, end: s + L, strand: 1, score: primerScore(p, { tmOpt }), warnings: primerWarnings(p, { tmMin, tmMax, gcMin, gcMax }) })
    }
  }
  /** @type {any[]} */
  const rev = []
  for (let e = to; e > Math.max(to - window, from + minLength); e--) {
    for (let L = minLength; L <= maxLength && e - L >= from; L++) {
      const site = template.slice(e - L, e)
      const p = primerStats(reverseComplement(site), salts)
      if (p.tm < tmMin - 5 || p.tm > tmMax + 5) continue
      if (p.gc < gcMin - 0.1 || p.gc > gcMax + 0.1) continue
      rev.push({ ...p, start: e - L + 1, end: e, strand: -1, score: primerScore(p, { tmOpt }), warnings: primerWarnings(p, { tmMin, tmMax, gcMin, gcMax }) })
    }
  }
  fwd.sort((a, b) => b.score - a.score)
  rev.sort((a, b) => b.score - a.score)

  const out = []
  for (const f of fwd.slice(0, 40)) {
    for (const r of rev.slice(0, 40)) {
      if (r.end <= f.start) continue
      const dTm = Math.abs(f.tm - r.tm)
      const cross = worstDuplex(f.seq, r.seq)
      const product = template.slice(f.start - 1, r.end)
      const score = (f.score + r.score) / 2 - dTm * 4 + Math.min(0, cross.dg + 8) * 2
      out.push({
        forward: f, reverse: r,
        deltaTm: dTm,
        crossDimer: cross.dg, crossDimerView: cross,
        product,
        productLength: product.length,
        productGc: product.length ? (product.match(/[GC]/g) || []).length / product.length : 0,
        /** Where the whole amplicon sits on the template, counting from 1. */
        from: f.start, to: r.end,
        annealing: Math.min(f.tm, r.tm) - 5,
        score,
        fwdOrder: fwdTail + f.seq,
        revOrder: revTail + r.seq,
      })
    }
  }
  out.sort((a, b) => b.score - a.score)
  // Keep pairs that are genuinely different, not twenty versions of the same primer.
  const kept = []
  for (const p of out) {
    if (kept.some((k) => Math.abs(k.forward.start - p.forward.start) < 3 && Math.abs(k.reverse.end - p.reverse.end) < 3)) continue
    kept.push(p)
    if (kept.length >= pairs) break
  }
  return { template, name, length: n, forward: fwd.slice(0, 10), reverse: rev.slice(0, 10), pairs: kept }
}

/** Common tails people add to a primer: restriction sites, overhangs and tags. */
export const TAILS = [
  { label: 'None', value: '' },
  { label: 'EcoRI site + clamp (GAATTC)', value: 'AAAGAATTC' },
  { label: 'BamHI site + clamp (GGATCC)', value: 'AAAGGATCC' },
  { label: 'HindIII site + clamp (AAGCTT)', value: 'AAAAAGCTT' },
  { label: 'XhoI site + clamp (CTCGAG)', value: 'AAACTCGAG' },
  { label: 'NdeI site + clamp (CATATG)', value: 'AAACATATG' },
  { label: 'NotI site + clamp (GCGGCCGC)', value: 'AAAGCGGCCGC' },
  { label: 'T7 promoter', value: 'TAATACGACTCACTATAGGG' },
  { label: 'Gibson overlap (fill in yourself)', value: '' },
]
