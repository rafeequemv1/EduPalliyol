// The engine behind the bioinformatics tools: sequence handling, translation, melting temperature,
// protein properties and nucleic acid quantities. Every constant below is from a published source,
// named where it is defined, so the numbers can be checked (tests/bio.test.ts).

/* ---------------------------------------------------------------- sequences */

export const DNA_COMPLEMENT = {
  A: 'T', T: 'A', G: 'C', C: 'G', U: 'A', N: 'N',
  R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
  B: 'V', V: 'B', D: 'H', H: 'D', '-': '-', '.': '.',
}
const RNA_COMPLEMENT = { ...DNA_COMPLEMENT, A: 'U', U: 'A', T: 'A' }

/** Strip FASTA headers, numbers and whitespace; keep letters, gaps and stops. */
export function cleanSequence(text = '') {
  const lines = String(text).split(/\r?\n/)
  /** @type {string[]} */
  const names = []
  /** @type {string[]} */
  const body = []
  for (const line of lines) {
    if (/^\s*[>;]/.test(line)) { names.push(line.replace(/^\s*[>;]\s*/, '').trim()); continue }
    body.push(line)
  }
  const seq = body.join('').replace(/[\s\d]/g, '').toUpperCase()
  return { name: names[0] || '', seq, headers: names }
}

/** Every record of a (possibly multi-record) FASTA, or one record for a bare sequence. */
export function parseFasta(text = '') {
  /** @type {{name: string, seq: string}[]} */
  const out = []
  /** @type {{name: string, seq: string} | null} */
  let cur = null
  for (const line of String(text).split(/\r?\n/)) {
    if (/^\s*>/.test(line)) {
      cur = { name: line.replace(/^\s*>\s*/, '').trim(), seq: '' }
      out.push(cur)
      continue
    }
    const part = line.replace(/[\s\d]/g, '').toUpperCase()
    if (!part) continue
    if (!cur) { cur = { name: '', seq: '' }; out.push(cur) }
    cur.seq += part
  }
  return out.filter((r) => r.seq)
}

/** 'dna', 'rna' or 'protein', guessed the way every sequence tool does: by which letters appear. */
export function guessKind(seq = '') {
  const s = seq.replace(/[^A-Z]/g, '')
  if (!s) return 'dna'
  const nt = (s.match(/[ACGTUN]/g) || []).length
  if (nt / s.length < 0.85) return 'protein'
  return (s.match(/U/g) || []).length > (s.match(/T/g) || []).length ? 'rna' : 'dna'
}

export function complement(seq = '', rna = false) {
  const map = rna ? RNA_COMPLEMENT : DNA_COMPLEMENT
  return seq.replace(/./g, (c) => map[c] || 'N')
}
export const reverse = (seq = '') => seq.split('').reverse().join('')
export const reverseComplement = (seq = '', rna = false) => reverse(complement(seq, rna))

/** Counts, GC content and GC skew. Ambiguous letters are counted but left out of the GC fraction. */
export function composition(seq = '') {
  /** @type {Record<string, number>} */
  const counts = {}
  for (const c of seq) counts[c] = (counts[c] || 0) + 1
  const g = counts.G || 0, c = counts.C || 0, a = counts.A || 0
  const t = (counts.T || 0) + (counts.U || 0)
  const known = g + c + a + t
  return {
    counts,
    length: seq.length,
    a, t, g, c,
    known,
    other: seq.length - known,
    gc: known ? (g + c) / known : 0,
    at: known ? (a + t) / known : 0,
    gcSkew: g + c ? (g - c) / (g + c) : 0,
    atSkew: a + t ? (a - t) / (a + t) : 0,
  }
}

/* -------------------------------------------------------------- translation */

/*
 * The genetic codes, written as NCBI writes them: the 64 codons in TCAG order. Table 1 is the
 * standard code; table 2 is the vertebrate mitochondrial code; table 11 is the bacterial, archaeal
 * and plant plastid code (same amino acids as table 1, more start codons).
 */
const BASES = ['T', 'C', 'A', 'G']
export const CODON_ORDER = (() => {
  /** @type {string[]} */
  const out = []
  for (const a of BASES) for (const b of BASES) for (const c of BASES) out.push(a + b + c)
  return out
})()

/**
 * @param {string} aas
 * @param {string[]} starts
 */
function codeFromString(aas, starts) {
  /** @type {Record<string, string>} */
  const table = {}
  CODON_ORDER.forEach((codon, i) => { table[codon] = aas[i] })
  return { table, starts }
}

export const GENETIC_CODES = {
  standard: {
    id: 1,
    name: 'Standard (NCBI table 1)',
    ...codeFromString('FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', ['ATG', 'CTG', 'TTG']),
  },
  vertebrate_mitochondrial: {
    id: 2,
    name: 'Vertebrate mitochondrial (NCBI table 2)',
    ...codeFromString('FFLLSSSSYY**CCWWLLLLPPPPHHQQRRRRIIMMTTTTNNKKSS**VVVVAAAADDEEGGGG', ['ATT', 'ATC', 'ATA', 'ATG', 'GTG']),
  },
  bacterial: {
    id: 11,
    name: 'Bacterial, archaeal and plant plastid (NCBI table 11)',
    ...codeFromString('FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', ['ATG', 'GTG', 'TTG', 'ATT', 'CTG']),
  },
}

const toDna = (seq) => seq.replace(/U/g, 'T')

/** Translate one frame. Incomplete trailing codons are dropped, as every tool does. */
/**
 * @param {string} code
 * @returns {{name: string, table: Record<string, string>, starts: string[]}}
 */
function getCode(code) {
  return /** @type {any} */ (GENETIC_CODES)[code] || GENETIC_CODES.standard
}

/**
 * @param {string} seq
 * @param {{code?: string, frame?: number, stop?: string}} [opts]
 */
export function translate(seq = '', { code = 'standard', frame = 1, stop = '*' } = {}) {
  const table = getCode(code).table
  const s = toDna(seq.replace(/[^A-Z]/g, ''))
  const start = frame > 0 ? frame - 1 : 0
  let out = ''
  for (let i = start; i + 3 <= s.length; i += 3) {
    const codon = s.slice(i, i + 3)
    const aa = table[codon]
    out += aa === undefined ? 'X' : aa === '*' ? stop : aa
  }
  return out
}

/** All six reading frames: +1..+3 on the sequence, -1..-3 on its reverse complement. */
/**
 * @param {string} seq
 * @param {{code?: string}} [opts]
 */
export function sixFrames(seq = '', { code = 'standard' } = {}) {
  const fwd = toDna(seq.replace(/[^A-Z]/g, ''))
  const rev = reverseComplement(fwd)
  const out = []
  for (let f = 1; f <= 3; f++) out.push({ frame: f, strand: '+', protein: translate(fwd, { code, frame: f }) })
  for (let f = 1; f <= 3; f++) out.push({ frame: -f, strand: '-', protein: translate(rev, { code, frame: f }) })
  return out
}

/**
 * Open reading frames in all six frames: from a start codon to the first in-frame stop.
 * Positions are 1-based on the sequence as given, counting along the forward strand.
 */
/**
 * @param {string} seq
 * @param {{code?: string, minAa?: number, anyStart?: boolean, requireStop?: boolean}} [opts]
 */
export function findOrfs(seq = '', { code = 'standard', minAa = 30, anyStart = false, requireStop = true } = {}) {
  const fwd = toDna(seq.replace(/[^A-Z]/g, ''))
  const rev = reverseComplement(fwd)
  const starts = anyStart ? null : new Set(getCode(code).starts.map(toDna))
  const table = getCode(code).table
  /** @type {{strand: string, frame: number, start: number, end: number, length: number, aa: number, protein: string, nt: string, stopped: boolean}[]} */
  const orfs = []
  for (const strand of ['+', '-']) {
    const s = strand === '+' ? fwd : rev
    for (let frame = 0; frame < 3; frame++) {
      let open = -1
      for (let i = frame; i + 3 <= s.length; i += 3) {
        const codon = s.slice(i, i + 3)
        const isStart = starts ? starts.has(codon) : table[codon] !== '*'
        if (open < 0 && isStart) open = i
        if (open >= 0 && table[codon] === '*') {
          push(s, strand, open, i + 3, true)
          open = -1
        }
      }
      if (open >= 0 && !requireStop) push(s, strand, open, s.length - ((s.length - open) % 3), false)
    }
  }
  function push(s, strand, from, to, stopped) {
    const nt = s.slice(from, to)
    const protein = translate(nt, { code }).replace(/\*$/, '')
    if (protein.length < minAa) return
    const start = strand === '+' ? from + 1 : s.length - to + 1
    const end = strand === '+' ? to : s.length - from
    orfs.push({ strand, frame: (strand === '+' ? 1 : -1) * ((from % 3) + 1), start, end, length: nt.length, aa: protein.length, protein, nt, stopped })
  }
  return orfs.sort((a, b) => b.aa - a.aa)
}

/* ----------------------------------------------------- melting temperature */

/*
 * Nearest-neighbour thermodynamics, SantaLucia (1998) "A unified view of polymer, dumbbell, and
 * oligonucleotide DNA nearest-neighbor thermodynamics", PNAS 95:1460. ΔH° in kcal/mol, ΔS° in
 * cal/(mol·K). The salt correction is the entropy term of the same paper:
 * ΔS°[Na+] = ΔS°[1 M] + 0.368 × (N − 1) × ln[Na+].
 */
export const NN = {
  AA: [-7.9, -22.2], TT: [-7.9, -22.2],
  AT: [-7.2, -20.4],
  TA: [-7.2, -21.3],
  CA: [-8.5, -22.7], TG: [-8.5, -22.7],
  GT: [-8.4, -22.4], AC: [-8.4, -22.4],
  CT: [-7.8, -21.0], AG: [-7.8, -21.0],
  GA: [-8.2, -22.2], TC: [-8.2, -22.2],
  CG: [-10.6, -27.2],
  GC: [-9.8, -24.4],
  GG: [-8.0, -19.9], CC: [-8.0, -19.9],
}
export const NN_INIT = { GC: [0.1, -2.8], AT: [2.3, 4.1] }
export const R_CAL = 1.9872

export const isSelfComplementary = (seq) => seq.length > 0 && seq === reverseComplement(seq)

/**
 * Melting temperature of a primer or short duplex.
 * `primerNM` is the total strand concentration CT; for PCR, where one strand is in large excess,
 * the convention (and what primer design tools report) is CT/4, which is what `x = 4` does.
 * Divalent magnesium is folded into an equivalent sodium concentration with the usual
 * [Na+]eq = [Na+] + 120 × sqrt([Mg2+] − [dNTP]) (von Ahsen et al. 2001).
 */
export function tmNearestNeighbour(seqIn = '', { primerNM = 250, naMM = 50, kMM = 0, trisMM = 0, mgMM = 0, dntpMM = 0 } = {}) {
  const seq = toDna(String(seqIn).replace(/[^ACGT]/gi, '').toUpperCase())
  if (seq.length < 2) return null
  let dH = 0
  let dS = 0
  for (let i = 0; i + 2 <= seq.length; i++) {
    const p = NN[seq.slice(i, i + 2)]
    if (!p) return null
    dH += p[0]
    dS += p[1]
  }
  for (const end of [seq[0], seq[seq.length - 1]]) {
    const p = end === 'G' || end === 'C' ? NN_INIT.GC : NN_INIT.AT
    dH += p[0]
    dS += p[1]
  }
  const selfComp = isSelfComplementary(seq)
  if (selfComp) dS += -1.4
  const free = Math.max(0, mgMM - dntpMM)
  const naEq = (naMM + kMM + trisMM / 2 + (free > 0 ? 120 * Math.sqrt(free) : 0)) / 1000
  const dSsalt = naEq > 0 ? dS + 0.368 * (seq.length - 1) * Math.log(naEq) : dS
  const ct = primerNM * 1e-9
  const x = selfComp ? 1 : 4
  const tmK = (dH * 1000) / (dSsalt + R_CAL * Math.log(ct / x))
  return {
    seq,
    length: seq.length,
    gc: composition(seq).gc,
    dH,
    dS,
    dSsalt,
    naEq: naEq * 1000,
    selfComp,
    tm: tmK - 273.15,
    tm1M: (dH * 1000) / (dS + R_CAL * Math.log(ct / x)) - 273.15,
  }
}

/** The Wallace rule, 2(A+T) + 4(G+C). Only meaningful for 14–20 bases. */
export function tmWallace(seq = '') {
  const c = composition(toDna(seq.toUpperCase()))
  return 2 * (c.a + c.t) + 4 * (c.g + c.c)
}

/** Marmur–Doty as corrected by Chester and Marmur (1975), for sequences over about 50 bases. */
export function tmGc(seq = '', naMM = 50) {
  const c = composition(toDna(seq.toUpperCase()))
  if (!c.known) return null
  return 81.5 + 16.6 * Math.log10(naMM / 1000) + 41 * c.gc - 500 / c.known
}

/* ------------------------------------------------------ protein properties */

/*
 * Average residue masses (g/mol): the residue, i.e. the amino acid less one water. A free amino
 * acid is the residue plus water, which is how the test checks them against published values
 * (glycine 75.07, alanine 89.09, tryptophan 204.23).
 */
export const AA_MASS = {
  G: 57.0519, A: 71.0788, S: 87.0782, P: 97.1167, V: 99.1326,
  T: 101.1051, C: 103.1388, L: 113.1594, I: 113.1594, N: 114.1038,
  D: 115.0886, Q: 128.1307, K: 128.1741, E: 129.1155, M: 131.1926,
  H: 137.1411, F: 147.1766, R: 156.1875, Y: 163.1760, W: 186.2132,
  U: 150.0388,
}
export const WATER = 18.01524

/** Kyte and Doolittle (1982) hydropathy. */
export const KD = {
  A: 1.8, R: -4.5, N: -3.5, D: -3.5, C: 2.5, Q: -3.5, E: -3.5, G: -0.4,
  H: -3.2, I: 4.5, L: 3.8, K: -3.9, M: 1.9, F: 2.8, P: -1.6, S: -0.8,
  T: -0.7, W: -0.9, Y: -1.3, V: 4.2,
}

/** The pK values ExPASy ProtParam uses (Bjellqvist et al. 1993). */
export const PKA = {
  nTerm: 7.5, cTerm: 3.55,
  positive: { K: 10.0, R: 12.0, H: 5.98 },
  negative: { D: 4.05, E: 4.45, C: 9.0, Y: 10.0 },
}

export const AA_NAMES = {
  A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly',
  H: 'His', I: 'Ile', L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser',
  T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', U: 'Sec',
}

const cleanProtein = (seq) => String(seq).toUpperCase().replace(/[^A-Z]/g, '').replace(/\*+$/, '')

/** Net charge of the chain at a pH, from the Henderson–Hasselbalch equation. */
export function netCharge(seqIn = '', pH = 7) {
  const seq = cleanProtein(seqIn)
  if (!seq.length) return 0
  let charge = 1 / (1 + 10 ** (pH - PKA.nTerm))
  charge -= 1 / (1 + 10 ** (PKA.cTerm - pH))
  for (const aa of seq) {
    const kPos = PKA.positive[aa]
    if (kPos !== undefined) charge += 1 / (1 + 10 ** (pH - kPos))
    const kNeg = PKA.negative[aa]
    if (kNeg !== undefined) charge -= 1 / (1 + 10 ** (kNeg - pH))
  }
  return charge
}

/** The pH at which the net charge is zero, found by bisection. */
export function isoelectricPoint(seq = '') {
  let lo = 0
  let hi = 14
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2
    if (netCharge(seq, mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * Molecular weight, pI, extinction coefficient, GRAVY, aliphatic index and composition.
 * ε280 = 5500·nTrp + 1490·nTyr + 125·n(cystine) (Gill and von Hippel 1989, as ProtParam uses it).
 * Aliphatic index = X(Ala) + 2.9·X(Val) + 3.9·(X(Ile) + X(Leu)) in mole per cent (Ikai 1980).
 */
export function proteinParams(seqIn = '') {
  const seq = cleanProtein(seqIn)
  const n = seq.length
  if (!n) return null
  /** @type {Record<string, number>} */
  const counts = {}
  let mass = WATER
  let unknown = 0
  let gravySum = 0
  let gravyN = 0
  for (const aa of seq) {
    counts[aa] = (counts[aa] || 0) + 1
    const m = AA_MASS[aa]
    if (m === undefined) unknown++
    else mass += m
    if (KD[aa] !== undefined) { gravySum += KD[aa]; gravyN++ }
  }
  const nW = counts.W || 0
  const nY = counts.Y || 0
  const nC = counts.C || 0
  const extReduced = 5500 * nW + 1490 * nY
  const extCystine = extReduced + 125 * Math.floor(nC / 2)
  const pct = (aa) => ((counts[aa] || 0) / n) * 100
  const pI = isoelectricPoint(seq)
  return {
    seq,
    length: n,
    unknown,
    counts,
    mass,
    pI,
    chargeAt7: netCharge(seq, 7),
    negative: (counts.D || 0) + (counts.E || 0),
    positive: (counts.R || 0) + (counts.K || 0),
    extReduced,
    extCystine,
    a280Reduced: extReduced / mass,
    a280Cystine: extCystine / mass,
    cystines: Math.floor(nC / 2),
    gravy: gravyN ? gravySum / gravyN : 0,
    aliphatic: pct('A') + 2.9 * pct('V') + 3.9 * (pct('I') + pct('L')),
    composition: Object.keys(AA_NAMES)
      .filter((aa) => counts[aa])
      .map((aa) => ({ aa, name: AA_NAMES[aa], n: counts[aa], pct: pct(aa) }))
      .sort((x, y) => y.n - x.n),
  }
}

/* --------------------------------------------- nucleic acid mass and amount */

/*
 * Monophosphate residue masses, the values every supplier's calculator uses:
 * ssDNA = 313.21·A + 304.20·T + 289.18·C + 329.21·G − 61.96 (the −61.96 removes the 5' phosphate)
 * ssRNA = 329.21·A + 306.17·U + 305.18·C + 345.21·G + 159.0
 */
export const DNA_NT_MASS = { A: 313.21, T: 304.20, C: 289.18, G: 329.21 }
export const RNA_NT_MASS = { A: 329.21, U: 306.17, C: 305.18, G: 345.21 }
/** ε260 of the free nucleotides, M⁻¹cm⁻¹. */
export const NT_EXT260 = { A: 15400, C: 7400, G: 11500, T: 8700, U: 9900 }
/** A260 = 1 corresponds to this many µg/mL. */
export const OD_FACTOR = { dsDNA: 50, ssDNA: 33, RNA: 40 }
/** The rule of thumb for a length with no sequence: g/mol per base pair or base. */
export const AVG_MASS = { dsDNA: 650, ssDNA: 330, RNA: 340 }
export const AVOGADRO = 6.02214076e23

export function ssDnaMass(seq = '') {
  const c = composition(toDna(seq.toUpperCase()))
  return DNA_NT_MASS.A * c.a + DNA_NT_MASS.T * c.t + DNA_NT_MASS.C * c.c + DNA_NT_MASS.G * c.g - 61.96
}
export function rnaMass(seq = '') {
  const s = seq.toUpperCase().replace(/T/g, 'U')
  const c = composition(s)
  return RNA_NT_MASS.A * c.a + RNA_NT_MASS.U * c.t + RNA_NT_MASS.C * c.c + RNA_NT_MASS.G * c.g + 159.0
}
export function dsDnaMass(seq = '') {
  return ssDnaMass(seq) + ssDnaMass(reverseComplement(toDna(seq.toUpperCase())))
}
export function oligoExtinction(seq = '') {
  const s = toDna(seq.toUpperCase())
  let e = 0
  for (const c of s) e += NT_EXT260[c] || 0
  return e
}

/**
 * Molecular weight from a sequence when there is one, or from a length and the rule of thumb when
 * there is not. `kind` is 'dsDNA', 'ssDNA' or 'RNA'.
 */
/**
 * @param {{seq?: string, length?: number, kind?: string}} [opts]
 */
export function nucleicMass({ seq = '', length = 0, kind = 'dsDNA' } = {}) {
  const s = String(seq).toUpperCase().replace(/[^ACGTU]/g, '')
  if (s) {
    const mw = kind === 'RNA' ? rnaMass(s) : kind === 'ssDNA' ? ssDnaMass(s) : dsDnaMass(s)
    return { mw, length: s.length, fromSequence: true }
  }
  const n = Number(length) || 0
  return { mw: n * AVG_MASS[kind], length: n, fromSequence: false }
}

/** Convert between mass, moles and copies for a known molecular weight. */
/**
 * @param {{mw?: number, ng?: number | null, pmol?: number | null, volumeUl?: number | null}} [opts]
 */
export function quantity({ mw = 0, ng = null, pmol = null, volumeUl = null } = {}) {
  if (!mw || mw <= 0) return null
  let mass = ng
  if (mass === null && pmol !== null) mass = (pmol * mw) / 1000
  if (mass === null) return null
  const moles = mass * 1e-9 / mw
  return {
    mw,
    ng: mass,
    pmol: (mass * 1000) / mw,
    fmol: (mass * 1e6) / mw,
    copies: moles * AVOGADRO,
    ngPerUl: volumeUl ? mass / volumeUl : null,
    nM: volumeUl ? ((mass * 1000) / mw) / (volumeUl / 1000) : null,
  }
}

/** Concentration from an A260 reading, by the usual µg/mL conventions. */
/**
 * @param {{a260?: number, kind?: string, dilution?: number}} [opts]
 */
export function fromOd260({ a260 = 1, kind = 'dsDNA', dilution = 1 } = {}) {
  const ugPerMl = a260 * OD_FACTOR[kind] * dilution
  return { ugPerMl, ngPerUl: ugPerMl }
}

/* ---------------------------------------------------------------- qPCR */

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length
const sd = (xs) => {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1))
}
export const stats = { mean, sd }

/**
 * Relative expression. 'ddct' is Livak and Schmittgen (2001) 2^−ΔΔCt, which assumes both assays
 * double every cycle; 'pfaffl' (Pfaffl 2001) uses the measured efficiencies instead.
 * Each argument is a list of replicate Ct values.
 */
/**
 * @param {{targetSample?: number[], refSample?: number[], targetControl?: number[], refControl?: number[], method?: string, eTarget?: number, eRef?: number}} [opts]
 */
export function relativeExpression({
  targetSample = [], refSample = [], targetControl = [], refControl = [],
  method = 'ddct', eTarget = 100, eRef = 100,
} = {}) {
  const ok = [targetSample, refSample, targetControl, refControl].every((a) => a.length)
  if (!ok) return null
  const m = {
    targetSample: mean(targetSample), refSample: mean(refSample),
    targetControl: mean(targetControl), refControl: mean(refControl),
  }
  const dCtSample = m.targetSample - m.refSample
  const dCtControl = m.targetControl - m.refControl
  const ddCt = dCtSample - dCtControl
  const fold = 2 ** -ddCt
  const et = 1 + eTarget / 100
  const er = 1 + eRef / 100
  const pfaffl = et ** (m.targetControl - m.targetSample) / er ** (m.refControl - m.refSample)
  // The usual error propagation: the standard deviation of ΔCt from the two assays' replicates.
  const sdSample = Math.sqrt(sd(targetSample) ** 2 + sd(refSample) ** 2)
  const sdControl = Math.sqrt(sd(targetControl) ** 2 + sd(refControl) ** 2)
  const sdDdct = Math.sqrt(sdSample ** 2 + sdControl ** 2)
  return {
    means: m,
    dCtSample,
    dCtControl,
    ddCt,
    fold,
    pfaffl,
    value: method === 'pfaffl' ? pfaffl : fold,
    log2: Math.log2(method === 'pfaffl' ? pfaffl : fold),
    sdSample,
    sdControl,
    sdDdct,
    range: [2 ** -(ddCt + sdDdct), 2 ** -(ddCt - sdDdct)].sort((a, b) => a - b),
    direction: ddCt < 0 ? 'up' : ddCt > 0 ? 'down' : 'unchanged',
  }
}

/** Efficiency from a standard curve slope: E = 10^(−1/slope) − 1. */
/** @param {number} slope @returns {number | null} */
export function efficiencyFromSlope(slope) {
  if (!slope || slope >= 0) return null
  return (10 ** (-1 / slope) - 1) * 100
}
