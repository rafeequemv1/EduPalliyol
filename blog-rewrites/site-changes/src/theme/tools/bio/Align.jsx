// Pairwise alignment: Needleman-Wunsch or Smith-Waterman, for DNA or protein.
import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, SegmentedToggle, TextField } from '@/design-system'
import { CodeOut, Num, Panel, Results } from '../qe/parts.jsx'
import { pct, fix } from './parts.jsx'
import { align, alignmentText, clean } from './align.js'

const EXAMPLES = {
  globins: {
    label: 'Human beta-globin and delta-globin (protein)',
    kind: 'protein',
    a: `>HBB human beta-globin
MVHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESFGDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH`,
    b: `>HBD human delta-globin
MVHLTPEEKTAVNALWGKVNVDAVGGEALGRLLVVYPWTQRFFESFGDLSSPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFSQLSELHCDKLHVDPENFRLLGNVLVCVLARNFGKEFTPQMQAAYQKVVAGVANALAHKYH`,
  },
  primers: {
    label: 'A gene fragment and a sequencing read (DNA)',
    kind: 'dna',
    a: `>reference
ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGG`,
    b: `>read with an insertion and two changes
ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGAGGGCAAGGTGAACGTGGATGAAGTTGGTGCTGAGGCCCTGGGCAGG`,
  },
}

export default function Align() {
  const [a, setA] = useState(EXAMPLES.globins.a)
  const [b, setB] = useState(EXAMPLES.globins.b)
  const [kind, setKind] = useState('protein')
  const [mode, setMode] = useState('global')
  const [match, setMatch] = useState('2')
  const [mismatch, setMismatch] = useState('-3')
  const [gapOpen, setGapOpen] = useState('5')
  const [gapExtend, setGapExtend] = useState('2')
  const [error, setError] = useState('')

  const cleanA = clean(a, kind), cleanB = clean(b, kind)
  const tooBig = cleanA.length * cleanB.length > 4e6

  const r = useMemo(() => {
    if (!cleanA.length || !cleanB.length || tooBig) return null
    return align(a, b, {
      mode, kind,
      match: Number(match) || 2,
      mismatch: Number(mismatch) || -3,
      gapOpen: Math.abs(Number(gapOpen)) || 5,
      gapExtend: Math.abs(Number(gapExtend)) || 2,
    })
  }, [a, b, kind, mode, match, mismatch, gapOpen, gapExtend, cleanA.length, cleanB.length, tooBig])

  async function onFile(set) {
    return async (e) => {
      const f = e.target.files && e.target.files[0]
      if (!f) return
      if (f.size > 2e6) { setError('That file is over 2 MB. Alignment is quadratic: paste a shorter region.'); return }
      try { set(await f.text()); setError('') } catch { setError('That file could not be read.') }
    }
  }

  return (
    <div className="qt-tool">
      <Panel title="Two sequences">
        <div className="qt-row">
          <SegmentedToggle label="Sequence type"
            options={[{ value: 'dna', label: 'DNA' }, { value: 'protein', label: 'Protein' }]}
            value={kind} onChange={setKind} />
          <SegmentedToggle label="Alignment"
            options={[{ value: 'global', label: 'Global (Needleman-Wunsch)' }, { value: 'local', label: 'Local (Smith-Waterman)' }]}
            value={mode} onChange={setMode} />
        </div>
        <div className="qt-row">
          <TextField label="First sequence" multiline rows={6} spellCheck={false} inputClassName="qt-mono" value={a} onChange={(e) => setA(e.target.value)} />
          <TextField label="Second sequence" multiline rows={6} spellCheck={false} inputClassName="qt-mono" value={b} onChange={(e) => setB(e.target.value)} />
        </div>
        <div className="qt-row">
          <FileInput label="Upload the first" buttonLabel="Upload file" accept=".txt,.fa,.fasta,.seq" onChange={onFile(setA)} />
          <FileInput label="Upload the second" buttonLabel="Upload file" accept=".txt,.fa,.fasta,.seq" onChange={onFile(setB)} />
        </div>
        <div className="qt-row is-tight">
          {kind === 'dna' && <Num label="Match" value={match} onChange={setMatch} />}
          {kind === 'dna' && <Num label="Mismatch" value={mismatch} onChange={setMismatch} />}
          <Num label="Gap open" value={gapOpen} onChange={setGapOpen} min={0} />
          <Num label="Gap extend" value={gapExtend} onChange={setGapExtend} min={0} />
        </div>
        {kind === 'protein' && <p className="qt-dim">Protein alignment scores with BLOSUM62, the matrix BLAST uses by default.</p>}
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="qt-row">
          {Object.entries(EXAMPLES).map(([k, ex]) => (
            <Button key={k} variant="secondary" size="sm" onClick={() => { setA(ex.a); setB(ex.b); setKind(ex.kind) }}>
              Load: {ex.label}
            </Button>
          ))}
        </div>
      </Panel>

      {tooBig && <Notice tone="warning">Those sequences are too long to align in the browser ({cleanA.length} × {cleanB.length}). Align a region of a few thousand bases at a time.</Notice>}

      {r && (
        <Panel title="Alignment">
          <Results
            items={[
              { label: 'Score', value: r.score },
              { label: 'Alignment length', value: r.length },
              { label: 'Identity', value: `${r.identities}/${r.length} (${pct(r.identity)})` },
              kind === 'protein' ? { label: 'Similarity', value: `${r.similars}/${r.length} (${pct(r.similarity)})` } : null,
              { label: 'Gaps', value: `${r.gaps}/${r.length} (${pct(r.gapFraction)})` },
              mode === 'local' ? { label: 'Region matched', value: `${r.startA}–${r.endA} against ${r.startB}–${r.endB}` } : null,
            ]}
          />
          <CodeOut title="The alignment" text={alignmentText(r)} filename="alignment.txt"
            note={kind === 'protein' ? 'A bar is an identical residue, a colon a conservative substitution by BLOSUM62.' : 'A bar is an identical base.'} />
        </Panel>
      )}

      {!r && !tooBig && <Notice tone="info">Paste two sequences to align them.</Notice>}
    </div>
  )
}
