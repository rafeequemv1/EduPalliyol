// Pairwise sequence alignment: Needleman-Wunsch (global, 1970) and Smith-Waterman (local, 1981),
// both with affine gap costs by Gotoh's method (1982) — a gap of length k costs open + k * extend.
// The dynamic programming is exact: for the scoring scheme you choose, the score returned is the
// best score any alignment of the two sequences can reach.

/** BLOSUM62 (Henikoff and Henikoff, 1992), the default matrix for protein alignment. */
const B62_ORDER = 'ARNDCQEGHILKMFPSTWYVBZX*'
const B62_ROWS = `
A  4 -1 -2 -2  0 -1 -1  0 -2 -1 -1 -1 -1 -2 -1  1  0 -3 -2  0 -2 -1  0 -4
R -1  5  0 -2 -3  1  0 -2  0 -3 -2  2 -1 -3 -2 -1 -1 -3 -2 -3 -1  0 -1 -4
N -2  0  6  1 -3  0  0  0  1 -3 -3  0 -2 -3 -2  1  0 -4 -2 -3  3  0 -1 -4
D -2 -2  1  6 -3  0  2 -1 -1 -3 -4 -1 -3 -3 -1  0 -1 -4 -3 -3  4  1 -1 -4
C  0 -3 -3 -3  9 -3 -4 -3 -3 -1 -1 -3 -1 -2 -3 -1 -1 -2 -2 -1 -3 -3 -2 -4
Q -1  1  0  0 -3  5  2 -2  0 -3 -2  1  0 -3 -1  0 -1 -2 -1 -2  0  3 -1 -4
E -1  0  0  2 -4  2  5 -2  0 -3 -3  1 -2 -3 -1  0 -1 -3 -2 -2  1  4 -1 -4
G  0 -2  0 -1 -3 -2 -2  6 -2 -4 -4 -2 -3 -3 -2  0 -2 -2 -3 -3 -1 -2 -1 -4
H -2  0  1 -1 -3  0  0 -2  8 -3 -3 -1 -2 -1 -2 -1 -2 -2  2 -3  0  0 -1 -4
I -1 -3 -3 -3 -1 -3 -3 -4 -3  4  2 -3  1  0 -3 -2 -1 -3 -1  3 -3 -3 -1 -4
L -1 -2 -3 -4 -1 -2 -3 -4 -3  2  4 -2  2  0 -3 -2 -1 -2 -1  1 -4 -3 -1 -4
K -1  2  0 -1 -3  1  1 -2 -1 -3 -2  5 -1 -3 -1  0 -1 -3 -2 -2  0  1 -1 -4
M -1 -1 -2 -3 -1  0 -2 -3 -2  1  2 -1  5  0 -2 -1 -1 -1 -1  1 -3 -1 -1 -4
F -2 -3 -3 -3 -2 -3 -3 -3 -1  0  0 -3  0  6 -4 -2 -2  1  3 -1 -3 -3 -1 -4
P -1 -2 -2 -1 -3 -1 -1 -2 -2 -3 -3 -1 -2 -4  7 -1 -1 -4 -3 -2 -2 -1 -2 -4
S  1 -1  1  0 -1  0  0  0 -1 -2 -2  0 -1 -2 -1  4  1 -3 -2 -2  0  0  0 -4
T  0 -1  0 -1 -1 -1 -1 -2 -2 -1 -1 -1 -1 -2 -1  1  5 -2 -2  0 -1 -1  0 -4
W -3 -3 -4 -4 -2 -2 -3 -2 -2 -3 -2 -3 -1  1 -4 -3 -2 11  2 -3 -4 -3 -2 -4
Y -2 -2 -2 -3 -2 -1 -2 -3  2 -1 -1 -2 -1  3 -3 -2 -2  2  7 -1 -3 -2 -1 -4
V  0 -3 -3 -3 -1 -2 -2 -3 -3  3  1 -2  1 -1 -2 -2  0 -3 -1  4 -3 -2 -1 -4
B -2 -1  3  4 -3  0  1 -1  0 -3 -4  0 -3 -3 -2  0 -1 -4 -3 -3  4  1 -1 -4
Z -1  0  0  1 -3  3  4 -2  0 -3 -3  1 -1 -3 -1  0 -1 -3 -2 -2  1  4 -1 -4
X  0 -1 -1 -1 -2 -1 -1 -1 -1 -1 -1 -1 -1 -1 -2  0  0 -2 -1 -1 -1 -1 -1 -4
* -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4  1
`.trim().split('\n')

/** @type {Record<string, Record<string, number>>} */
export const BLOSUM62 = (() => {
  /** @type {Record<string, Record<string, number>>} */
  const m = {}
  for (const row of B62_ROWS) {
    const parts = row.trim().split(/\s+/)
    const letter = parts[0]
    const vals = parts.slice(1).map(Number)
    /** @type {Record<string, number>} */
    const r = {}
    B62_ORDER.split('').forEach((c, j) => { r[c] = vals[j] })
    m[letter] = r
  }
  return m
})()

/** The pairs BLOSUM62 scores above zero, which is what a ":" means in an alignment. */
export function similar(a, b) {
  const row = BLOSUM62[a]
  return !!row && (row[b] || 0) > 0
}

/**
 * Align two sequences.
 *
 * @param {string} aIn first sequence
 * @param {string} bIn second sequence
 * @param {{mode?: 'global' | 'local', kind?: 'dna' | 'protein', match?: number, mismatch?: number,
 *          gapOpen?: number, gapExtend?: number}} [opts]
 *   gapOpen and gapExtend are costs, given as positive numbers; a gap of length k costs
 *   gapOpen + k * gapExtend.
 */
export function align(aIn, bIn, {
  mode = 'global', kind = 'dna', match = 2, mismatch = -3, gapOpen = 5, gapExtend = 2,
} = {}) {
  const a = clean(aIn, kind), b = clean(bIn, kind)
  const n = a.length, m = b.length
  const score = (x, y) => {
    if (kind === 'protein') {
      const row = BLOSUM62[x] || BLOSUM62.X
      const v = row[y]
      return v === undefined ? (BLOSUM62.X[y] === undefined ? -1 : BLOSUM62.X[y]) : v
    }
    return x === y ? match : mismatch
  }
  if (!n || !m) return empty(a, b, mode, kind)
  const NEG = -1e9
  const local = mode === 'local'
  // M: ends aligned, X: gap in b (a consumed), Y: gap in a (b consumed).
  const M = mat(n + 1, m + 1, NEG), X = mat(n + 1, m + 1, NEG), Y = mat(n + 1, m + 1, NEG)
  const pM = mat(n + 1, m + 1, 0), pX = mat(n + 1, m + 1, 0), pY = mat(n + 1, m + 1, 0)
  M[0][0] = 0
  if (!local) {
    for (let i = 1; i <= n; i++) { X[i][0] = -gapOpen - gapExtend * i; pX[i][0] = 1 }
    for (let j = 1; j <= m; j++) { Y[0][j] = -gapOpen - gapExtend * j; pY[0][j] = 2 }
  } else {
    for (let i = 1; i <= n; i++) M[i][0] = 0
    for (let j = 1; j <= m; j++) M[0][j] = 0
  }
  let best = -Infinity, bi = 0, bj = 0, bk = 0
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const s = score(a[i - 1], b[j - 1])
      const prev = [M[i - 1][j - 1], X[i - 1][j - 1], Y[i - 1][j - 1]]
      let k = prev[0] >= prev[1] ? (prev[0] >= prev[2] ? 0 : 2) : (prev[1] >= prev[2] ? 1 : 2)
      let v = prev[k] + s
      if (local && v < 0) { v = 0; k = 3 }
      M[i][j] = v; pM[i][j] = k

      const openX = M[i - 1][j] - gapOpen - gapExtend
      const extX = X[i - 1][j] - gapExtend
      const closeX = Y[i - 1][j] - gapOpen - gapExtend
      X[i][j] = Math.max(openX, extX, closeX)
      pX[i][j] = X[i][j] === extX ? 1 : X[i][j] === openX ? 0 : 2

      const openY = M[i][j - 1] - gapOpen - gapExtend
      const extY = Y[i][j - 1] - gapExtend
      const closeY = X[i][j - 1] - gapOpen - gapExtend
      Y[i][j] = Math.max(openY, extY, closeY)
      pY[i][j] = Y[i][j] === extY ? 2 : Y[i][j] === openY ? 0 : 1

      if (local && M[i][j] > best) { best = M[i][j]; bi = i; bj = j; bk = 0 }
    }
  }
  let i, j, state
  if (local) {
    if (best <= 0) return empty(a, b, mode, kind)
    i = bi; j = bj; state = bk
  } else {
    i = n; j = m
    const ends = [M[n][m], X[n][m], Y[n][m]]
    state = ends[0] >= ends[1] ? (ends[0] >= ends[2] ? 0 : 2) : (ends[1] >= ends[2] ? 1 : 2)
    best = ends[state]
  }
  let ra = '', rb = ''
  while (i > 0 || j > 0) {
    if (local && state === 0 && M[i][j] === 0) break
    if (state === 0) {
      if (i === 0 || j === 0) { state = i === 0 ? 2 : 1; continue }
      ra = a[i - 1] + ra; rb = b[j - 1] + rb
      const next = pM[i][j]
      i--; j--
      state = next === 3 ? 0 : next
      if (next === 3) break
    } else if (state === 1) {
      if (i === 0) { state = 2; continue }
      ra = a[i - 1] + ra; rb = '-' + rb
      const next = pX[i][j]
      i--
      state = next
    } else {
      if (j === 0) { state = 1; continue }
      ra = '-' + ra; rb = b[j - 1] + rb
      const next = pY[i][j]
      j--
      state = next
    }
  }
  return summarise(a, b, ra, rb, best, mode, kind, i, j)
}

function summarise(a, b, ra, rb, score, mode, kind, startA = 0, startB = 0) {
  let identities = 0, similars = 0, gaps = 0, mid = ''
  for (let k = 0; k < ra.length; k++) {
    const x = ra[k], y = rb[k]
    if (x === '-' || y === '-') { gaps++; mid += ' ' }
    else if (x === y) { identities++; similars++; mid += '|' }
    else if (kind === 'protein' && similar(x, y)) { similars++; mid += ':' }
    else mid += ' '
  }
  const len = ra.length || 1
  return {
    mode, kind, score,
    a, b,
    alignedA: ra, alignedB: rb, midline: mid,
    length: ra.length,
    identities, similars, gaps,
    identity: identities / len,
    similarity: similars / len,
    gapFraction: gaps / len,
    /** Where the aligned part starts in each sequence, counting from 1. */
    startA: startA + 1, startB: startB + 1,
    endA: startA + countLetters(ra), endB: startB + countLetters(rb),
  }
}

const countLetters = (s) => s.replace(/-/g, '').length

function empty(a, b, mode, kind) {
  return {
    mode, kind, score: 0, a, b, alignedA: '', alignedB: '', midline: '', length: 0,
    identities: 0, similars: 0, gaps: 0, identity: 0, similarity: 0, gapFraction: 0,
    startA: 1, startB: 1, endA: 0, endB: 0,
  }
}

function mat(rows, cols, fill) {
  const out = new Array(rows)
  for (let i = 0; i < rows; i++) out[i] = new Array(cols).fill(fill)
  return out
}

/** Strip FASTA headers, numbers and whitespace, and keep only letters the alphabet allows. */
export function clean(text = '', kind = 'dna') {
  const body = String(text).split(/\r?\n/).filter((l) => !l.startsWith('>')).join('')
  const up = body.toUpperCase().replace(/[^A-Z-]/g, '').replace(/-/g, '')
  return kind === 'protein' ? up.replace(/[^A-Z*]/g, '') : up.replace(/[^ACGTUN]/g, '').replace(/U/g, 'T')
}

/** The alignment as the blocks people are used to reading, 60 columns at a time. */
export function alignmentBlocks(r, width = 60) {
  const out = []
  let posA = r.startA, posB = r.startB
  for (let k = 0; k < r.alignedA.length; k += width) {
    const ca = r.alignedA.slice(k, k + width)
    const cb = r.alignedB.slice(k, k + width)
    const na = countLetters(ca), nb = countLetters(cb)
    out.push({
      aStart: posA, aEnd: posA + na - 1, a: ca,
      mid: r.midline.slice(k, k + width),
      bStart: posB, bEnd: posB + nb - 1, b: cb,
    })
    posA += na; posB += nb
  }
  return out
}

/** The alignment as a text file, in the shape EMBOSS writes. */
export function alignmentText(r, width = 60) {
  const lines = [
    `# Pairwise alignment (${r.mode === 'local' ? 'Smith-Waterman, local' : 'Needleman-Wunsch, global'})`,
    `# Score     ${r.score}`,
    `# Length    ${r.length}`,
    `# Identity  ${r.identities}/${r.length} (${(r.identity * 100).toFixed(1)}%)`,
    r.kind === 'protein' ? `# Similarity ${r.similars}/${r.length} (${(r.similarity * 100).toFixed(1)}%)` : null,
    `# Gaps      ${r.gaps}/${r.length} (${(r.gapFraction * 100).toFixed(1)}%)`,
    '',
  ].filter(Boolean)
  for (const bl of alignmentBlocks(r, width)) {
    lines.push(`seq1  ${String(bl.aStart).padStart(6)} ${bl.a} ${bl.aEnd}`)
    lines.push(`      ${' '.repeat(6)} ${bl.mid}`)
    lines.push(`seq2  ${String(bl.bStart).padStart(6)} ${bl.b} ${bl.bEnd}`)
    lines.push('')
  }
  return lines.join('\n')
}

/** Hamming distance, for two sequences of the same length (no alignment, just a column count). */
export function hamming(a, b) {
  const n = Math.min(a.length, b.length)
  let d = Math.abs(a.length - b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) d++
  return d
}
