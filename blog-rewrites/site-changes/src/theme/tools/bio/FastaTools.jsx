// FASTA and FASTQ utilities: check a file, see what is in it, then filter, rename, de-duplicate
// and write it back out.
import { useMemo, useState } from 'react'
import { Button, Checkbox, FileInput, Notice, SegmentedToggle, Select, Table, TextField } from '@/design-system'
import { Chart, CodeOut, Num, Panel, Results } from '../qe/parts.jsx'
import { pct, fix } from './parts.jsx'
import {
  parseFastaRecords, parseFastq, fileStats, toFasta, toFastq, applyOps, fastaProblems, guessOffset, recordStats,
} from './fastx.js'

const EXAMPLE = `>contig_1 assembled from run 7
ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC
GTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAG
>contig_2 short one
ATGGTGCACCTGACTCCTGAGG
>contig_1 the same name again
TTTTTTTTTTTTTTTTTTTTNNNNNNNNNN
>contig_3
ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC`

const EXAMPLE_FASTQ = `@read1 instrument:1:1
ACGTACGTACGTACGTACGT
+
IIIIIIIIIIIIIIII9999
@read2 instrument:1:2
ACGTACGTACGTACGTACGA
+
IIIIIIIIIII999999!!!
@read3 instrument:1:3
TTTTACGTACGTACGTACGT
+
IIIIIIIIIIIIIIIIIIII`

export default function FastaTools() {
  const [text, setText] = useState(EXAMPLE)
  const [format, setFormat] = useState('fasta')
  const [error, setError] = useState('')
  const [width, setWidth] = useState('60')
  const [minLength, setMinLength] = useState('')
  const [maxLength, setMaxLength] = useState('')
  const [dedupeById, setDedupeById] = useState(false)
  const [dedupeBySequence, setDedupeBySequence] = useState(false)
  const [upper, setUpper] = useState(false)
  const [rename, setRename] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [idsKeep, setIdsKeep] = useState('')
  const [idsDrop, setIdsDrop] = useState('')

  const parsed = useMemo(() => {
    if (format === 'fastq') {
      const { records, problems } = parseFastq(text)
      return { records, problems: problems.map((p) => ({ record: 'line ' + p.line, text: p.text })) }
    }
    const records = parseFastaRecords(text)
    return { records, problems: fastaProblems(records) }
  }, [text, format])

  const offset = useMemo(
    () => (format === 'fastq' ? guessOffset(parsed.records.map((r) => r.qual || '')) : null),
    [parsed.records, format]
  )

  const stats = useMemo(
    () => fileStats(parsed.records, { quality: format === 'fastq', offset: offset ? offset.offset : 33 }),
    [parsed.records, format, offset]
  )

  const out = useMemo(
    () => applyOps(parsed.records, {
      minLength: Number(minLength) || 0,
      maxLength: Number(maxLength) || 0,
      dedupeById, dedupeBySequence, upper, rename, sortBy, idsKeep, idsDrop,
    }),
    [parsed.records, minLength, maxLength, dedupeById, dedupeBySequence, upper, rename, sortBy, idsKeep, idsDrop]
  )

  async function onFile(e) {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    if (f.size > 2e7) { setError('That file is over 20 MB. Split it first, or take a subset.'); return }
    try {
      const t = await f.text()
      setText(t)
      setFormat(t.trimStart().startsWith('@') ? 'fastq' : 'fasta')
      setError('')
    } catch { setError('That file could not be read.') }
  }

  const lengths = parsed.records.map((r) => r.seq.length)
  const histogram = useMemo(() => buildHistogram(lengths), [lengths.join(',')])

  return (
    <div className="qt-tool">
      <Panel title="Your file">
        <div className="qt-row">
          <SegmentedToggle label="Format"
            options={[{ value: 'fasta', label: 'FASTA' }, { value: 'fastq', label: 'FASTQ' }]}
            value={format} onChange={setFormat} />
          <FileInput label="Upload" buttonLabel="Upload file" accept=".txt,.fa,.fasta,.fsa,.fq,.fastq,.seq" onChange={onFile} />
        </div>
        <TextField label={format === 'fastq' ? 'FASTQ' : 'FASTA'} multiline rows={10} spellCheck={false}
          inputClassName="qt-mono" value={text} onChange={(e) => setText(e.target.value)}
          hint="Everything runs in your browser: nothing you paste or upload is sent anywhere." />
        <div className="qt-row">
          <Button variant="secondary" size="sm" onClick={() => { setText(EXAMPLE); setFormat('fasta') }}>Load a FASTA example</Button>
          <Button variant="secondary" size="sm" onClick={() => { setText(EXAMPLE_FASTQ); setFormat('fastq') }}>Load a FASTQ example</Button>
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
      </Panel>

      {parsed.records.length > 0 && (
        <Panel title="What is in it">
          <Results
            items={[
              { label: 'Records', value: stats.records },
              { label: 'Total bases', value: stats.bases.toLocaleString() },
              { label: 'Shortest', value: `${stats.min} bp` },
              { label: 'Longest', value: `${stats.max} bp` },
              { label: 'Mean length', value: fix(stats.mean, 1) },
              { label: 'Median length', value: fix(stats.median, 1) },
              { label: 'N50', value: stats.n50, hint: 'Half the bases are in records at least this long' },
              { label: 'GC content', value: pct(stats.gc) },
              stats.ns ? { label: 'N bases', value: stats.ns } : null,
              stats.duplicateIds.length ? { label: 'Repeated ids', value: stats.duplicateIds.join(', ') } : null,
              stats.duplicateSequences ? { label: 'Repeated sequences', value: stats.duplicateSequences } : null,
            ]}
          />
          {offset && <p className="qt-dim">Quality looks like {offset.name}.</p>}
          {stats.quality && (
            <Results
              items={[
                { label: 'Mean quality', value: `Q${fix(stats.quality.meanQ, 1)}` },
                { label: 'Bases at Q20 or better', value: pct(stats.quality.q20) },
                { label: 'Bases at Q30 or better', value: pct(stats.quality.q30) },
                { label: 'Mean error rate', value: pct(stats.quality.meanError, 2), hint: 'The average of 10^(−Q/10), not 10^(−meanQ/10)' },
              ]}
            />
          )}
        </Panel>
      )}

      {parsed.problems.length > 0 && (
        <Panel title="Problems">
          <Table label="Problems">
            <thead><tr><th>Where</th><th>What</th></tr></thead>
            <tbody>{parsed.problems.slice(0, 40).map((p, i) => <tr key={i}><td>{p.record}</td><td>{p.text}</td></tr>)}</tbody>
          </Table>
        </Panel>
      )}

      {stats.quality && stats.quality.perPosition.length > 1 && (
        <Panel title="Quality along the read">
          <Chart
            series={[{ name: 'Mean Q', points: stats.quality.perPosition.map((p) => [p.position, p.meanQ]) }]}
            xLabel="Position in the read" yLabel="Mean quality (Phred)"
            hlines={[{ at: 30, label: 'Q30' }, { at: 20, label: 'Q20' }]}
            filename="quality" height={300}
          />
        </Panel>
      )}

      {histogram.length > 1 && (
        <Panel title="Length distribution">
          <Chart series={[{ name: 'Records', points: histogram }]} xLabel="Length (bp)" yLabel="Records"
            filename="lengths" height={280} legend={false} />
        </Panel>
      )}

      {parsed.records.length > 0 && (
        <Panel title="Clean it up">
          <div className="qt-row is-tight">
            <Num label="Keep records at least" value={minLength} onChange={setMinLength} min={0} optional hint="bp" />
            <Num label="and at most" value={maxLength} onChange={setMaxLength} min={0} optional hint="bp" />
            <Num label="Wrap at" value={width} onChange={setWidth} min={0} hint="0 puts each sequence on one line" />
          </div>
          <div className="qt-row">
            <TextField label="Keep only these ids" placeholder="contig_1 contig_3" value={idsKeep} onChange={(e) => setIdsKeep(e.target.value)} />
            <TextField label="Drop these ids" placeholder="contig_2" value={idsDrop} onChange={(e) => setIdsDrop(e.target.value)} />
          </div>
          <div className="qt-row">
            <TextField label="Rename records" placeholder="contig_{n}" value={rename} onChange={(e) => setRename(e.target.value)}
              hint="{n} is the record number, {id} the old id, {len} the length" />
            <Select label="Sort by" value={sortBy} onValueChange={setSortBy}
              options={[{ value: '', label: 'Keep the file order' }, { value: 'length', label: 'Length, longest first' }, { value: 'id', label: 'Id, A to Z' }]} />
          </div>
          <div className="qt-chips">
            <Checkbox label="Drop repeated ids" checked={dedupeById} onChange={(e) => setDedupeById(e.target.checked)} />
            <Checkbox label="Drop repeated sequences" checked={dedupeBySequence} onChange={(e) => setDedupeBySequence(e.target.checked)} />
            <Checkbox label="Upper case the sequence" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          </div>
          <Results
            items={[
              { label: 'Records kept', value: `${out.length} of ${parsed.records.length}` },
              { label: 'Bases kept', value: out.reduce((s, r) => s + r.seq.length, 0).toLocaleString() },
            ]}
          />
          <CodeOut
            title={format === 'fastq' ? 'FASTQ out' : 'FASTA out'}
            text={format === 'fastq' ? toFastq(out) : toFasta(out, { width: Number(width) || 0 })}
            filename={format === 'fastq' ? 'cleaned.fastq' : 'cleaned.fasta'}
          />
          {format === 'fastq' && (
            <CodeOut title="The same reads as FASTA" text={toFasta(out, { width: Number(width) || 0, header: (r) => r.id })} filename="reads.fasta" />
          )}
        </Panel>
      )}

      {parsed.records.length > 0 && (
        <Panel title="Record by record">
          <Table label="Records">
            <thead><tr><th>Id</th><th>Length</th><th>GC</th><th>N</th><th>Description</th></tr></thead>
            <tbody>
              {parsed.records.slice(0, 50).map((r, i) => {
                const st = recordStats(r.seq)
                return (
                  <tr key={i}>
                    <td className="qt-mono">{r.id}</td>
                    <td>{st.length}</td>
                    <td>{pct(st.gc, 1)}</td>
                    <td>{st.n || '—'}</td>
                    <td>{r.description || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
          {parsed.records.length > 50 && <p className="qt-dim">Showing the first 50 of {parsed.records.length}.</p>}
        </Panel>
      )}
    </div>
  )
}

/** Record lengths as a small histogram, with a sensible bin width. */
function buildHistogram(lengths) {
  if (lengths.length < 2) return []
  const min = Math.min(...lengths), max = Math.max(...lengths)
  if (max === min) return []
  const bins = Math.min(30, Math.max(5, Math.round(Math.sqrt(lengths.length) * 2)))
  const w = (max - min) / bins
  const counts = new Array(bins).fill(0)
  for (const l of lengths) counts[Math.min(bins - 1, Math.floor((l - min) / w))]++
  return counts.map((c, i) => [min + w * (i + 0.5), c])
}
