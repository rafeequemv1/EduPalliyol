// FASTA and FASTQ: parsing, checking, rewrapping, renaming, filtering, de-duplicating, and the
// read statistics you want before anything else — length distribution, GC, N content and, for
// FASTQ, the quality scores.

/** A FASTA record. */
export function parseFastaRecords(text = '') {
  /** @type {{header: string, id: string, description: string, seq: string, line: number}[]} */
  const out = []
  let cur = null
  const lines = String(text).split(/\r?\n/)
  const leading = []
  lines.forEach((raw, i) => {
    const line = raw.trim()
    if (line.startsWith('>')) {
      if (cur) out.push(cur)
      const header = line.slice(1).trim()
      const sp = header.search(/\s/)
      cur = {
        header,
        id: sp === -1 ? header : header.slice(0, sp),
        description: sp === -1 ? '' : header.slice(sp + 1).trim(),
        seq: '',
        line: i + 1,
      }
    } else if (line) {
      if (cur) cur.seq += line.replace(/\s|\d/g, '')
      else leading.push(line.replace(/\s|\d/g, ''))
    }
  })
  if (cur) out.push(cur)
  // A bare sequence with no header at all is still something people paste.
  if (!out.length && leading.length) {
    out.push({ header: 'sequence', id: 'sequence', description: '', seq: leading.join(''), line: 1 })
  }
  return out
}

/** A FASTQ record: four lines each, with the quality string the same length as the sequence. */
export function parseFastq(text = '') {
  const lines = String(text).split(/\r?\n/)
  /** @type {{id: string, description: string, seq: string, qual: string, line: number}[]} */
  const out = []
  /** @type {{line: number, text: string}[]} */
  const problems = []
  let i = 0
  while (i < lines.length) {
    while (i < lines.length && !lines[i].trim()) i++
    if (i >= lines.length) break
    const head = lines[i]
    if (!head.startsWith('@')) {
      problems.push({ line: i + 1, text: 'A record must start with @ — found ' + short(head) })
      i++
      continue
    }
    const seq = (lines[i + 1] || '').trim()
    const plus = (lines[i + 2] || '').trim()
    const qual = (lines[i + 3] || '').trim()
    if (!plus.startsWith('+')) problems.push({ line: i + 3, text: 'The third line of a record must start with + — found ' + short(plus) })
    if (seq.length !== qual.length) problems.push({ line: i + 4, text: `The quality line is ${qual.length} characters but the sequence is ${seq.length}` })
    const header = head.slice(1).trim()
    const sp = header.search(/\s/)
    out.push({
      id: sp === -1 ? header : header.slice(0, sp),
      description: sp === -1 ? '' : header.slice(sp + 1).trim(),
      seq: seq.toUpperCase(), qual, line: i + 1,
    })
    i += 4
  }
  return { records: out, problems }
}

const short = (s) => (s && s.length > 30 ? s.slice(0, 30) + '…' : s || '(empty line)')

/** Phred+33 (Sanger and Illumina 1.8+) is the only encoding still in use; Phred+64 is offered too. */
export function phred(qual, offset = 33) {
  const out = []
  for (let i = 0; i < qual.length; i++) out.push(qual.charCodeAt(i) - offset)
  return out
}

/** The chance a base is wrong, from its quality score: P = 10^(−Q/10). */
export const errorProbability = (q) => Math.pow(10, -q / 10)

/** Which offset a quality string was written with, judged from the characters it uses. */
export function guessOffset(quals) {
  let min = Infinity, max = -Infinity
  for (const q of quals) {
    for (let i = 0; i < q.length; i++) {
      const c = q.charCodeAt(i)
      if (c < min) min = c
      if (c > max) max = c
    }
  }
  if (!isFinite(min)) return { offset: 33, name: 'Phred+33', min: 0, max: 0 }
  if (min < 59) return { offset: 33, name: 'Phred+33 (Sanger, Illumina 1.8+)', min, max }
  if (min >= 64) return { offset: 64, name: 'Phred+64 (Illumina 1.3–1.7)', min, max }
  return { offset: 33, name: 'Phred+33 (probably)', min, max }
}

/** Length, GC, N and ambiguity for one sequence. */
export function recordStats(seq) {
  const s = String(seq).toUpperCase()
  let gc = 0, n = 0, amb = 0
  for (const c of s) {
    if (c === 'G' || c === 'C') gc++
    else if (c === 'N') n++
    if (!'ACGTU'.includes(c)) amb++
  }
  const known = s.length - amb
  return { length: s.length, gc: known > 0 ? gc / known : 0, n, ambiguous: amb }
}

/** A summary of a whole file: counts, length distribution and GC. */
export function fileStats(records, { quality = false, offset = 33 } = {}) {
  const lengths = records.map((r) => r.seq.length)
  const total = lengths.reduce((a, b) => a + b, 0)
  const sorted = lengths.slice().sort((a, b) => b - a)
  let acc = 0, n50 = 0
  for (const l of sorted) { acc += l; if (acc >= total / 2) { n50 = l; break } }
  let gc = 0, known = 0, ns = 0
  for (const r of records) {
    const st = recordStats(r.seq)
    gc += st.gc * (r.seq.length - st.ambiguous)
    known += r.seq.length - st.ambiguous
    ns += st.n
  }
  const ids = records.map((r) => r.id)
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i)
  const seqs = records.map((r) => r.seq)
  const dupSeqs = seqs.filter((s, i) => seqs.indexOf(s) !== i)
  const out = {
    records: records.length,
    bases: total,
    min: sorted.length ? sorted[sorted.length - 1] : 0,
    max: sorted.length ? sorted[0] : 0,
    mean: records.length ? total / records.length : 0,
    median: median(lengths),
    n50,
    gc: known ? gc / known : 0,
    ns,
    duplicateIds: [...new Set(dupIds)],
    duplicateSequences: new Set(dupSeqs).size,
    /** @type {null | {meanQ: number, q20: number, q30: number, perPosition: {position: number, meanQ: number}[], meanError: number}} */
    quality: null,
  }
  if (quality) {
    let sum = 0, count = 0, q20 = 0, q30 = 0
    /** @type {{sum: number, n: number}[]} */
    const byPos = []
    for (const r of records) {
      const qs = phred(r.qual || '', offset)
      qs.forEach((q, i) => {
        sum += q; count++
        if (q >= 20) q20++
        if (q >= 30) q30++
        byPos[i] = byPos[i] || { sum: 0, n: 0 }
        byPos[i].sum += q; byPos[i].n++
      })
    }
    out.quality = {
      meanQ: count ? sum / count : 0,
      q20: count ? q20 / count : 0,
      q30: count ? q30 / count : 0,
      perPosition: byPos.map((p, i) => ({ position: i + 1, meanQ: p.n ? p.sum / p.n : 0 })),
      /** The mean error rate, which is not the same as the error rate of the mean Q. */
      meanError: count ? sumErrors(records, offset) / count : 0,
    }
  }
  return out
}

function sumErrors(records, offset) {
  let s = 0
  for (const r of records) for (const q of phred(r.qual || '', offset)) s += errorProbability(q)
  return s
}

function median(xs) {
  if (!xs.length) return 0
  const s = xs.slice().sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Write records back out as FASTA, wrapped at a width (0 keeps each sequence on one line). */
export function toFasta(records, { width = 60, header = (r) => r.header || r.id } = {}) {
  return records.map((r) => {
    const h = '>' + header(r)
    if (!width) return `${h}\n${r.seq}`
    const lines = []
    for (let i = 0; i < r.seq.length; i += width) lines.push(r.seq.slice(i, i + width))
    return `${h}\n${lines.join('\n')}`
  }).join('\n') + '\n'
}

/** FASTQ back out, four lines a record. */
export function toFastq(records) {
  return records.map((r) => `@${r.id}${r.description ? ' ' + r.description : ''}\n${r.seq}\n+\n${r.qual}`).join('\n') + '\n'
}

/**
 * The operations the utility page offers, each one a pure function of the record list.
 *
 * @param {{id: string, header?: string, description?: string, seq: string, qual?: string}[]} records
 */
export function applyOps(records, {
  minLength = 0, maxLength = 0, dedupeById = false, dedupeBySequence = false,
  idsKeep = '', idsDrop = '', upper = false, rename = '', sortBy = '',
} = {}) {
  let out = records.slice()
  const keep = idList(idsKeep), drop = idList(idsDrop)
  if (keep.length) out = out.filter((r) => keep.includes(r.id))
  if (drop.length) out = out.filter((r) => !drop.includes(r.id))
  if (minLength) out = out.filter((r) => r.seq.length >= minLength)
  if (maxLength) out = out.filter((r) => r.seq.length <= maxLength)
  if (dedupeById) {
    const seen = new Set()
    out = out.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
  }
  if (dedupeBySequence) {
    const seen = new Set()
    out = out.filter((r) => (seen.has(r.seq) ? false : (seen.add(r.seq), true)))
  }
  if (upper) out = out.map((r) => ({ ...r, seq: r.seq.toUpperCase() }))
  if (rename) {
    out = out.map((r, i) => {
      const id = rename
        .replace(/\{n\}/g, String(i + 1))
        .replace(/\{id\}/g, r.id)
        .replace(/\{len\}/g, String(r.seq.length))
      return { ...r, id, header: id + (r.description ? ' ' + r.description : '') }
    })
  }
  if (sortBy === 'length') out = out.slice().sort((a, b) => b.seq.length - a.seq.length)
  if (sortBy === 'id') out = out.slice().sort((a, b) => a.id.localeCompare(b.id))
  return out
}

const idList = (s) => String(s).split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)

/** Things that are worth warning about in a FASTA file. */
export function fastaProblems(records) {
  const out = []
  const ids = new Map()
  records.forEach((r, i) => {
    if (!r.seq.length) out.push({ record: r.id, text: 'The record has a header but no sequence' })
    const bad = [...new Set((r.seq.match(/[^ACGTUNRYSWKMBDHVX*A-Z-]/gi) || []))]
    if (bad.length) out.push({ record: r.id, text: 'Characters that are not sequence: ' + bad.join(' ') })
    if (ids.has(r.id)) out.push({ record: r.id, text: `The same id appears again (first at record ${ids.get(r.id) + 1})` })
    else ids.set(r.id, i)
    if (/\s$/.test(r.header || '')) out.push({ record: r.id, text: 'The header ends in a space' })
  })
  return out
}
