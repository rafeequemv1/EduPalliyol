// Codon usage and codon optimisation.
//
// The usage tables are the relative synonymous frequencies from the Kazusa Codon Usage Database
// (CUTG, Nakamura et al. 2000), as redistributed in machine-readable form by the Edinburgh Genome
// Foundry's python_codon_tables. For each amino acid the frequencies of its codons sum to 1.
//
// One line per organism: key|scientific name|note|64 frequencies, in TTT TTC TTA TTG ... GGG order.
const TABLES = `
e_coli|Escherichia coli|E. coli K-12 and B strains, the usual bacterial expression host.|.57 .43 .13 .13 .15 .15 .12 .15 .57 .43 .64 .07 .44 .56 .29 1 .1 .1 .04 .5 .16 .12 .19 .53 .57 .43 .35 .65 .38 .4 .06 .1 .51 .42 .07 1 .16 .44 .13 .27 .45 .55 .76 .24 .15 .28 .04 .02 .26 .22 .15 .37 .16 .27 .21 .36 .63 .37 .69 .31 .34 .41 .11 .15
b_subtilis|Bacillus subtilis|A Gram-positive bacterial host, common for secreted protein.|.68 .32 .21 .16 .2 .13 .23 .1 .65 .35 .61 .15 .46 .54 .24 1 .23 .11 .05 .24 .28 .09 .19 .44 .68 .32 .52 .48 .18 .2 .1 .17 .49 .37 .13 1 .16 .17 .4 .27 .56 .44 .7 .3 .11 .23 .25 .1 .28 .26 .2 .26 .24 .22 .28 .26 .64 .36 .68 .32 .19 .34 .31 .16
s_cerevisiae|Saccharomyces cerevisiae|Baker's yeast.|.59 .41 .28 .29 .26 .16 .21 .1 .56 .44 .47 .23 .63 .37 .3 1 .13 .06 .14 .11 .31 .15 .42 .12 .64 .36 .69 .31 .14 .06 .07 .04 .46 .26 .27 1 .35 .22 .3 .14 .59 .41 .58 .42 .16 .11 .48 .21 .39 .21 .21 .19 .38 .22 .29 .11 .65 .35 .7 .3 .47 .19 .22 .12
h_sapiens|Homo sapiens|Human: mammalian cell culture, mRNA and gene therapy work.|.46 .54 .08 .13 .19 .22 .15 .05 .44 .56 .3 .24 .46 .54 .47 1 .13 .2 .07 .4 .29 .32 .28 .11 .42 .58 .27 .73 .08 .18 .11 .2 .36 .47 .17 1 .25 .36 .28 .11 .47 .53 .43 .57 .15 .24 .21 .21 .18 .24 .12 .46 .27 .4 .23 .11 .46 .54 .42 .58 .16 .34 .25 .25
m_musculus|Mus musculus|Mouse.|.44 .56 .07 .13 .2 .22 .14 .05 .43 .57 .28 .23 .48 .52 .49 1 .13 .2 .08 .39 .31 .3 .29 .1 .41 .59 .26 .74 .08 .17 .12 .19 .34 .5 .16 1 .25 .35 .29 .1 .43 .57 .39 .61 .15 .24 .22 .22 .17 .25 .12 .46 .29 .38 .23 .09 .45 .55 .41 .59 .18 .33 .26 .23
d_melanogaster|Drosophila melanogaster|Fruit fly; a reasonable stand-in for insect cell work.|.38 .62 .05 .18 .08 .24 .09 .2 .37 .63 .41 .33 .29 .71 .25 1 .1 .15 .09 .43 .13 .33 .25 .29 .4 .6 .3 .7 .16 .33 .15 .15 .34 .47 .19 1 .17 .38 .2 .26 .44 .56 .3 .7 .14 .25 .09 .11 .19 .24 .11 .47 .19 .45 .17 .19 .53 .47 .33 .67 .21 .43 .29 .07
c_elegans|Caenorhabditis elegans|Nematode.|.49 .51 .11 .23 .21 .13 .26 .15 .56 .44 .43 .18 .55 .45 .39 1 .25 .17 .09 .14 .18 .09 .53 .2 .61 .39 .66 .34 .21 .1 .23 .09 .53 .31 .16 1 .32 .18 .34 .15 .62 .38 .59 .41 .15 .1 .29 .08 .39 .22 .16 .23 .36 .2 .31 .13 .68 .32 .62 .38 .2 .12 .59 .08
g_gallus|Gallus gallus|Chicken.|.45 .55 .08 .13 .18 .2 .15 .07 .4 .6 .32 .2 .4 .6 .47 1 .13 .18 .06 .41 .27 .3 .28 .14 .4 .6 .27 .73 .1 .19 .1 .18 .35 .46 .18 1 .25 .31 .3 .14 .43 .57 .44 .56 .14 .26 .22 .21 .21 .22 .12 .45 .29 .32 .26 .13 .5 .5 .43 .57 .18 .31 .27 .25
`

/** Every codon, in the standard TCAG order (TTT, TTC, TTA, TTG, TCT...). */
export const CODONS = (() => {
  const out = []
  for (const a of 'TCAG') for (const b of 'TCAG') for (const c of 'TCAG') out.push(a + b + c)
  return out
})()

/**
 * The usage tables.
 * @type {Record<string, {key: string, name: string, note: string, freq: Record<string, number>}>}
 */
export const USAGE = {}
for (const line of TABLES.trim().split('\n')) {
  const [key, name, note, vals] = line.split('|')
  const nums = vals.split(' ').map(Number)
  /** @type {Record<string, number>} */
  const freq = {}
  CODONS.forEach((c, i) => { freq[c] = nums[i] })
  USAGE[key] = { key, name, note, freq }
}

export const HOSTS = Object.values(USAGE)

import { GENETIC_CODES, translate, cleanSequence } from './seq.js'
import { ENZYMES, BY_NAME, siteRegex, revcompIupac } from './enzymes.js'

/** Which codons code for each amino acid, in the standard genetic code. */
export const SYNONYMS = (() => {
  /** @type {Record<string, string[]>} */
  const out = {}
  const table = GENETIC_CODES.standard.table
  for (const c of CODONS) {
    const aa = table[c]
    ;(out[aa] = out[aa] || []).push(c)
  }
  return out
})()

/** The amino acid each codon codes for. */
export const AA_OF = GENETIC_CODES.standard.table

/**
 * The relative adaptiveness w of every codon for a host: its frequency divided by the frequency of
 * the most used codon for the same amino acid (Sharp and Li 1987). The best codon has w = 1.
 */
export function relativeAdaptiveness(hostKey) {
  const host = USAGE[hostKey] || USAGE.e_coli
  /** @type {Record<string, number>} */
  const w = {}
  for (const [aa, codons] of Object.entries(SYNONYMS)) {
    const max = Math.max(...codons.map((c) => host.freq[c]))
    for (const c of codons) w[c] = max > 0 ? host.freq[c] / max : 0
  }
  return w
}

/**
 * Codon adaptation index: the geometric mean of the relative adaptiveness of a sequence's codons
 * (Sharp and Li 1987). A sequence built only from each amino acid's favourite codon scores 1.
 * Met and Trp have one codon each and stops are not translated, so all three are left out.
 */
export function cai(dna, hostKey = 'e_coli') {
  const w = relativeAdaptiveness(hostKey)
  const seq = cleanDnaSeq(dna)
  let sum = 0, n = 0
  for (let i = 0; i + 3 <= seq.length; i += 3) {
    const c = seq.slice(i, i + 3)
    const aa = AA_OF[c]
    if (!aa || aa === '*' || aa === 'M' || aa === 'W') continue
    const v = w[c]
    if (!v) continue
    sum += Math.log(v); n++
  }
  return n ? Math.exp(sum / n) : 0
}

/** Only A, C, G, T, upper case, U read as T. */
export function cleanDnaSeq(text = '') {
  const { seq } = cleanSequence(text)
  return seq.toUpperCase().replace(/U/g, 'T').replace(/[^ACGT]/g, '')
}

/** The GC of the whole sequence and of the third position of each codon. */
export function gcStats(dna) {
  const seq = cleanDnaSeq(dna)
  let gc = 0, gc3 = 0, n3 = 0
  for (let i = 0; i < seq.length; i++) {
    if (seq[i] === 'G' || seq[i] === 'C') gc++
    if (i % 3 === 2) { n3++; if (seq[i] === 'G' || seq[i] === 'C') gc3++ }
  }
  return { gc: seq.length ? gc / seq.length : 0, gc3: n3 ? gc3 / n3 : 0, length: seq.length }
}

/** A protein sequence from either a protein or a coding sequence. */
export function asProtein(text, { isDna = false } = {}) {
  if (!isDna) {
    const { seq } = cleanSequence(text)
    return seq.toUpperCase().replace(/[^A-Z*]/g, '')
  }
  return translate(cleanDnaSeq(text), { code: 'standard' }).protein
}

const forbiddenPatterns = (avoid) => {
  const out = []
  for (const name of avoid) {
    const e = BY_NAME[String(name).toLowerCase()]
    if (!e) continue
    out.push({ label: e.name, re: new RegExp(siteRegex(e.site), 'g') })
    const rc = revcompIupac(e.site)
    if (rc !== e.site) out.push({ label: e.name, re: new RegExp(siteRegex(rc), 'g') })
  }
  return out
}

/**
 * Write a coding sequence for a protein, in a host's preferred codons.
 *
 * strategy:
 *   'best'      always the host's most used codon for each amino acid. The highest CAI, but long
 *               runs of the same codon, which can itself slow translation.
 *   'sampled'   each codon drawn at random in proportion to how often the host uses it, so the
 *               sequence keeps the host's overall codon distribution.
 *   'balanced'  the most used codon, except where that would create a forbidden site, a long
 *               homopolymer or a GC run; then the next best codon that avoids it.
 *
 * Codons whose relative adaptiveness is below `minUsage` are never used, which is how rare codons
 * (E. coli AGG, AGA, ATA, CTA, CCC) are kept out.
 * @param {string} proteinIn
 * @param {{host?: string, strategy?: string, minUsage?: number, avoid?: string[], avoidRuns?: number, seed?: number}} [opts]
 */
export function optimise(proteinIn, {
  host = 'e_coli', strategy = 'balanced', minUsage = 0.1,
  avoid = [], avoidRuns = 6, seed = 1,
} = {}) {
  const protein = String(proteinIn).toUpperCase().replace(/[^A-Z*]/g, '')
  const table = USAGE[host] || USAGE.e_coli
  const w = relativeAdaptiveness(host)
  const bad = forbiddenPatterns(avoid)
  let state = seed >>> 0 || 1
  const rand = () => {
    // xorshift32, so a given seed always gives the same sequence
    state ^= state << 13; state >>>= 0
    state ^= state >> 17
    state ^= state << 5; state >>>= 0
    return state / 4294967296
  }
  const choices = (aa) => {
    const all = SYNONYMS[aa] || []
    const keep = all.filter((c) => w[c] >= minUsage)
    const use = keep.length ? keep : all
    return use.slice().sort((a, b) => table.freq[b] - table.freq[a])
  }
  let dna = ''
  const changes = []
  for (const aa of protein) {
    const opts = choices(aa)
    if (!opts.length) continue
    let pick = opts[0]
    if (strategy === 'sampled') {
      const total = opts.reduce((s, c) => s + table.freq[c], 0)
      let r = rand() * total
      pick = opts[opts.length - 1]
      for (const c of opts) { r -= table.freq[c]; if (r <= 0) { pick = c; break } }
    } else if (strategy === 'balanced') {
      const ok = opts.find((c) => !violates(dna + c, bad, avoidRuns))
      pick = ok || opts[0]
      if (ok && ok !== opts[0]) changes.push({ at: dna.length / 3 + 1, aa, from: opts[0], to: ok })
    }
    dna += pick
  }
  dna = repair(dna, bad, opts2(choices))
  const left = bad.filter((p) => { p.re.lastIndex = 0; return p.re.test(dna) }).map((p) => p.label)
  return {
    protein,
    dna,
    host: table.name,
    strategy,
    cai: cai(dna, host),
    ...gcStats(dna),
    changes,
    /** Sites that could not be designed out, usually because the protein itself forces them. */
    remainingSites: [...new Set(left)],
    longestRun: longestRun(dna),
  }
}


/** The codon choices for an amino acid, best first, as `repair` needs them. */
const opts2 = (choices) => (aa) => choices(aa)

/**
 * A second pass over a finished sequence: wherever a forbidden site survived, try every synonymous
 * codon of every codon the site touches, and keep the first swap that clears it without creating
 * another. A site that no swap can clear is reported instead, which happens when the protein
 * sequence itself forces it.
 */
function repair(dna, bad, choicesFor) {
  if (!bad.length) return dna
  const hits = (s) => {
    let n = 0
    for (const p of bad) { p.re.lastIndex = 0; n += (s.match(p.re) || []).length }
    return n
  }
  for (let pass = 0; pass < 40; pass++) {
    let hit = null
    for (const p of bad) {
      p.re.lastIndex = 0
      const m = p.re.exec(dna)
      if (m) { hit = { at: m.index, len: m[0].length }; break }
    }
    if (!hit) return dna
    let fixed = false
    const before = hits(dna)
    const first = Math.floor(hit.at / 3)
    const last = Math.floor((hit.at + hit.len - 1) / 3)
    for (let ci = first; ci <= last && !fixed; ci++) {
      const here = dna.slice(ci * 3, ci * 3 + 3)
      const aa = AA_OF[here]
      if (!aa) continue
      for (const alt of choicesFor(aa)) {
        if (alt === here) continue
        const trial = dna.slice(0, ci * 3) + alt + dna.slice(ci * 3 + 3)
        // Keep the swap only if it removes a site without creating another somewhere else.
        if (hits(trial) < before) { dna = trial; fixed = true; break }
      }
    }
    if (!fixed) return dna
  }
  return dna
}

/** True when the tail of a sequence has just picked up a forbidden site or a long run. */
function violates(dna, bad, avoidRuns) {
  const tail = dna.slice(-24)
  for (const p of bad) { p.re.lastIndex = 0; if (p.re.test(tail)) return true }
  return avoidRuns > 0 && longestRun(tail) >= avoidRuns
}

/** The longest run of one base. */
export function longestRun(dna) {
  let best = 0, run = 0, last = ''
  for (const c of dna) { run = c === last ? run + 1 : 1; last = c; if (run > best) best = run }
  return best
}

/**
 * Compare a sequence's own codon usage with a host's, codon by codon: how often the sequence uses
 * each codon, how often the host does, and the relative adaptiveness.
 */
export function usageTable(dna, hostKey = 'e_coli') {
  const seq = cleanDnaSeq(dna)
  const host = USAGE[hostKey] || USAGE.e_coli
  const w = relativeAdaptiveness(hostKey)
  /** @type {Record<string, number>} */
  const counts = {}
  let total = 0
  for (let i = 0; i + 3 <= seq.length; i += 3) {
    const c = seq.slice(i, i + 3)
    if (!AA_OF[c]) continue
    counts[c] = (counts[c] || 0) + 1; total++
  }
  /** @type {Record<string, number>} */
  const aaTotals = {}
  for (const [c, n] of Object.entries(counts)) aaTotals[AA_OF[c]] = (aaTotals[AA_OF[c]] || 0) + n
  return CODONS.map((c) => {
    const aa = AA_OF[c]
    const n = counts[c] || 0
    return {
      codon: c, aa, count: n,
      /** Share of this amino acid's codons in the sequence. */
      fraction: aaTotals[aa] ? n / aaTotals[aa] : 0,
      perThousand: total ? (n / total) * 1000 : 0,
      hostFraction: host.freq[c],
      w: w[c],
      rare: w[c] < 0.2,
    }
  }).filter((r) => r.aa)
}

/** Enzymes worth offering as "sites to design out": the common cloning and assembly ones. */
export const COMMON_SITES = [
  'EcoRI', 'BamHI', 'HindIII', 'XhoI', 'XbaI', 'SalI', 'PstI', 'NotI', 'NcoI', 'NdeI',
  'SpeI', 'KpnI', 'SacI', 'SmaI', 'BglII', 'EcoRV', 'AgeI', 'MluI', 'AscI', 'PacI',
  'BsaI', 'BsmBI', 'BbsI', 'SapI', 'AarI',
].filter((n) => BY_NAME[n.toLowerCase()])

/** The enzyme table, for the site pickers. */
export const ENZYME_NAMES = ENZYMES.map((e) => e.name)
