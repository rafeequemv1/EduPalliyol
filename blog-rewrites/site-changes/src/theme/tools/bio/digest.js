// Restriction digests: where each enzyme cuts a sequence, and what fragments come out.
// The enzyme data itself is in enzymes.js (REBASE). Everything here works on a plain string of
// A, C, G and T, linear or circular, and nothing is sent anywhere.
import { ENZYMES, BY_NAME, siteRegex, revcompIupac, expectedFrequency } from './enzymes.js'
import { cleanSequence } from './seq.js'

/**
 * Every place an enzyme cuts.
 *
 * A site is found on the top strand, and — when the enzyme's recognition sequence is not its own
 * reverse complement — on the bottom strand too. `top` and `bottom` are positions in top-strand
 * coordinates: the number of bases to the left of the cut, so a cut of 0 is before the first base.
 *
 * @param {string} seq the sequence, plain A/C/G/T
 * @param {{name: string, site: string, size: number, cut5: number, cut3: number, ovhg: number}} e
 * @param {{circular?: boolean}} [opts]
 * @returns {{top: number, bottom: number, start: number, strand: 1 | -1}[]}
 */
export function cutSites(seq, e, { circular = false } = {}) {
  const n = seq.length
  if (!n) return []
  // On a circle a site can straddle the join, so search the sequence with its own start added back.
  const extra = circular ? Math.max(e.size, Math.abs(e.cut5), Math.abs(e.cut3)) + 2 : 0
  const hay = circular ? seq + seq.slice(0, Math.min(extra, n)) : seq
  const out = []
  const seen = new Set()
  const add = (top, bottom, start, strand) => {
    if (!circular && (top < 0 || top > n || bottom < 0 || bottom > n)) return
    const t = circular ? ((top % n) + n) % n : top
    const b = circular ? ((bottom % n) + n) % n : bottom
    const s = circular ? ((start % n) + n) % n : start
    const key = `${t}:${b}:${strand}`
    if (seen.has(key)) return
    seen.add(key)
    out.push({ top: t, bottom: b, start: s, strand })
  }
  const scan = (pattern, onHit) => {
    const re = new RegExp(pattern, 'g')
    for (let i = 0; i <= hay.length - pattern.length; i++) {
      re.lastIndex = i
      const m = re.exec(hay)
      if (!m) break
      if (m.index >= n && circular) break
      onHit(m.index)
      i = m.index
    }
  }
  scan(siteRegex(e.site), (i) => add(i + e.cut5, i + e.cut3, i, 1))
  const rc = revcompIupac(e.site)
  if (rc !== e.site) {
    // The enzyme sits on the bottom strand: its cuts are mirrored about the site.
    scan(siteRegex(rc), (i) => add(i + e.size - e.cut3, i + e.size - e.cut5, i, -1))
  }
  return out.sort((a, b) => a.top - b.top || a.bottom - b.bottom)
}

/** The overhang a cut leaves, as the single-stranded bases and which end they are on. */
export function overhangOf(seq, site, ovhg, { circular = false } = {}) {
  if (!ovhg) return { kind: 'blunt', seq: '' }
  const n = seq.length
  const a = Math.min(site.top, site.bottom)
  const b = Math.max(site.top, site.bottom)
  let s = ''
  if (b <= n && b - a <= n) {
    for (let i = a; i < b; i++) s += seq[circular ? ((i % n) + n) % n : i] || ''
  }
  return { kind: site.top < site.bottom ? "5' overhang" : "3' overhang", seq: s }
}

/**
 * Digest a sequence with one or more enzymes.
 *
 * Fragment lengths are the distance between cuts on the top strand, which is what a gel shows.
 * A linear sequence with n cuts gives n + 1 fragments; a circle gives n (and 1 when nothing cuts).
 *
 * @param {string} seqIn
 * @param {string[]} names enzyme names
 * @param {{circular?: boolean}} [opts]
 */
export function digest(seqIn, names, { circular = false } = {}) {
  const seq = cleanDna(seqIn)
  const n = seq.length
  const used = names.map((x) => BY_NAME[String(x).toLowerCase()]).filter(Boolean)
  const cuts = []
  for (const e of used) {
    for (const s of cutSites(seq, e, { circular })) {
      cuts.push({ enzyme: e.name, ...s, ends: overhangOf(seq, s, e.ovhg, { circular }) })
    }
  }
  cuts.sort((a, b) => a.top - b.top)
  const frags = []
  if (!n) return { length: 0, circular, enzymes: used.map((e) => e.name), cuts, fragments: frags }
  if (!cuts.length) {
    frags.push({ start: 0, end: n, length: n, from: null, to: null, circular })
  } else if (circular) {
    for (let i = 0; i < cuts.length; i++) {
      const a = cuts[i].top
      const b = cuts[(i + 1) % cuts.length].top
      const len = i === cuts.length - 1 ? n - a + b : b - a
      frags.push({ start: a, end: b, length: len, from: cuts[i].enzyme, to: cuts[(i + 1) % cuts.length].enzyme, circular: false })
    }
  } else {
    let prev = 0, prevE = null
    for (const c of cuts) {
      frags.push({ start: prev, end: c.top, length: c.top - prev, from: prevE, to: c.enzyme, circular: false })
      prev = c.top; prevE = c.enzyme
    }
    frags.push({ start: prev, end: n, length: n - prev, from: prevE, to: null, circular: false })
  }
  return {
    length: n,
    circular,
    enzymes: used.map((e) => e.name),
    cuts,
    fragments: frags,
    /** The fragments as a gel would show them, largest first. */
    bands: frags.map((f) => f.length).sort((a, b) => b - a),
  }
}

/** Only A, C, G and T: anything else (including ambiguity codes) is dropped before a digest. */
export function cleanDna(text = '') {
  const { seq } = cleanSequence(text)
  return seq.toUpperCase().replace(/U/g, 'T').replace(/[^ACGT]/g, '')
}

/**
 * How many times every enzyme cuts, for the whole table.
 *
 * @param {string} seqIn
 * @param {{circular?: boolean, only?: string[], supplier?: string, minSite?: number}} [opts]
 */
export function surveyAll(seqIn, { circular = false, only = null, supplier = '', minSite = 0 } = {}) {
  const seq = cleanDna(seqIn)
  const list = only
    ? only.map((x) => BY_NAME[String(x).toLowerCase()]).filter(Boolean)
    : ENZYMES.filter((e) => (!supplier || e.suppliers.includes(supplier)) && e.size >= minSite)
  const rows = []
  for (const e of list) {
    const sites = cutSites(seq, e, { circular })
    rows.push({
      name: e.name,
      site: e.site,
      size: e.size,
      ends: e.ends,
      ovhg: e.ovhg,
      outside: e.outside,
      suppliers: e.suppliers,
      count: sites.length,
      positions: sites.map((s) => s.top),
      expected: expectedFrequency(e.site),
    })
  }
  rows.sort((a, b) => a.name.localeCompare(b.name))
  return {
    length: seq.length,
    rows,
    cutters: rows.filter((r) => r.count > 0),
    unique: rows.filter((r) => r.count === 1),
    nonCutters: rows.filter((r) => r.count === 0),
  }
}

/** Enzymes that leave the same overhang, so their ends can be ligated together. */
export function compatibleWith(name) {
  const e = BY_NAME[String(name).toLowerCase()]
  if (!e || !e.ovhg) return []
  const mine = overhangSignature(e)
  if (!mine) return []
  return ENZYMES.filter((o) => o.name !== e.name && o.ovhg === e.ovhg && overhangSignature(o) === mine)
    .map((o) => o.name)
}

/**
 * The bases an enzyme leaves hanging, when its site fixes them. BamHI (G^GATCC) always leaves GATC,
 * so it is compatible with BglII, BclI and Sau3AI; BsaI leaves whatever four bases follow its site,
 * so it has no fixed signature and nothing is listed for it.
 */
export function overhangSignature(e) {
  const a = Math.min(e.cut5, e.cut3)
  const b = Math.max(e.cut5, e.cut3)
  if (a < 0 || b > e.size) return null
  const s = e.site.slice(a, b)
  return /^[ACGT]+$/.test(s) ? s : null
}

/** A reasonable ladder for a gel picture, in base pairs. */
export const LADDERS = {
  '1 kb': [10000, 8000, 6000, 5000, 4000, 3000, 2000, 1500, 1000, 500],
  '1 kb Plus': [10000, 8000, 6000, 5000, 4000, 3000, 2000, 1650, 1000, 850, 650, 500, 400, 300, 200, 100],
  '100 bp': [1500, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100],
}

/**
 * Where a fragment runs on an agarose gel. Migration against the log of the length is close to
 * straight over the range a gel resolves, which is all this needs to be for a picture.
 */
export function migration(bp, { top = 10000, bottom = 100 } = {}) {
  const lo = Math.log10(Math.max(bottom, 1)), hi = Math.log10(Math.max(top, bottom + 1))
  const v = (hi - Math.log10(Math.min(Math.max(bp, 1), top * 2))) / (hi - lo)
  return Math.max(0, Math.min(1, v))
}
