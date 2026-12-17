// Shared pieces of the bioinformatics tools: the sequence box (paste, upload, examples) and the
// example sequences themselves. Design-system controls only.
import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, Select, TextField } from '@/design-system'
import { cleanSequence, composition, guessKind } from './seq.js'

export const EXAMPLES = {
  hbb: {
    name: 'Human beta-globin (HBB), start of the coding sequence',
    kind: 'dna',
    seq: `>HBB start of CDS
ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC
GTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAG
AGGTTCTTTGAGTCCTTTGGGGATCTGTCCACTCCTGATGCTGTTATGGGCAACCCTAAG`,
  },
  puc19: {
    name: 'pUC19 plasmid (2686 bp, circular)',
    kind: 'dna',
    seq: `>pUC19 (2686 bp, circular)
TCGCGCGTTTCGGTGATGACGGTGAAAACCTCTGACACATGCAGCTCCCGGAGACGGTCA
CAGCTTGTCTGTAAGCGGATGCCGGGAGCAGACAAGCCCGTCAGGGCGCGTCAGCGGGTG
TTGGCGGGTGTCGGGGCTGGCTTAACTATGCGGCATCAGAGCAGATTGTACTGAGAGTGC
ACCATATGCGGTGTGAAATACCGCACAGATGCGTAAGGAGAAAATACCGCATCAGGCGCC
ATTCGCCATTCAGGCTGCGCAACTGTTGGGAAGGGCGATCGGTGCGGGCCTCTTCGCTAT
TACGCCAGCTGGCGAAAGGGGGATGTGCTGCAAGGCGATTAAGTTGGGTAACGCCAGGGT
TTTCCCAGTCACGACGTTGTAAAACGACGGCCAGTGAATTCGAGCTCGGTACCCGGGGAT
CCTCTAGAGTCGACCTGCAGGCATGCAAGCTTGGCGTAATCATGGTCATAGCTGTTTCCT
GTGTGAAATTGTTATCCGCTCACAATTCCACACAACATACGAGCCGGAAGCATAAAGTGT
AAAGCCTGGGGTGCCTAATGAGTGAGCTAACTCACATTAATTGCGTTGCGCTCACTGCCC
GCTTTCCAGTCGGGAAACCTGTCGTGCCAGCTGCATTAATGAATCGGCCAACGCGCGGGG
AGAGGCGGTTTGCGTATTGGGCGCTCTTCCGCTTCCTCGCTCACTGACTCGCTGCGCTCG
GTCGTTCGGCTGCGGCGAGCGGTATCAGCTCACTCAAAGGCGGTAATACGGTTATCCACA
GAATCAGGGGATAACGCAGGAAAGAACATGTGAGCAAAAGGCCAGCAAAAGGCCAGGAAC
CGTAAAAAGGCCGCGTTGCTGGCGTTTTTCCATAGGCTCCGCCCCCCTGACGAGCATCAC
AAAAATCGACGCTCAAGTCAGAGGTGGCGAAACCCGACAGGACTATAAAGATACCAGGCG
TTTCCCCCTGGAAGCTCCCTCGTGCGCTCTCCTGTTCCGACCCTGCCGCTTACCGGATAC
CTGTCCGCCTTTCTCCCTTCGGGAAGCGTGGCGCTTTCTCATAGCTCACGCTGTAGGTAT
CTCAGTTCGGTGTAGGTCGTTCGCTCCAAGCTGGGCTGTGTGCACGAACCCCCCGTTCAG
CCCGACCGCTGCGCCTTATCCGGTAACTATCGTCTTGAGTCCAACCCGGTAAGACACGAC
TTATCGCCACTGGCAGCAGCCACTGGTAACAGGATTAGCAGAGCGAGGTATGTAGGCGGT
GCTACAGAGTTCTTGAAGTGGTGGCCTAACTACGGCTACACTAGAAGAACAGTATTTGGT
ATCTGCGCTCTGCTGAAGCCAGTTACCTTCGGAAAAAGAGTTGGTAGCTCTTGATCCGGC
AAACAAACCACCGCTGGTAGCGGTGGTTTTTTTGTTTGCAAGCAGCAGATTACGCGCAGA
AAAAAAGGATCTCAAGAAGATCCTTTGATCTTTTCTACGGGGTCTGACGCTCAGTGGAAC
GAAAACTCACGTTAAGGGATTTTGGTCATGAGATTATCAAAAAGGATCTTCACCTAGATC
CTTTTAAATTAAAAATGAAGTTTTAAATCAATCTAAAGTATATATGAGTAAACTTGGTCT
GACAGTTACCAATGCTTAATCAGTGAGGCACCTATCTCAGCGATCTGTCTATTTCGTTCA
TCCATAGTTGCCTGACTCCCCGTCGTGTAGATAACTACGATACGGGAGGGCTTACCATCT
GGCCCCAGTGCTGCAATGATACCGCGAGACCCACGCTCACCGGCTCCAGATTTATCAGCA
ATAAACCAGCCAGCCGGAAGGGCCGAGCGCAGAAGTGGTCCTGCAACTTTATCCGCCTCC
ATCCAGTCTATTAATTGTTGCCGGGAAGCTAGAGTAAGTAGTTCGCCAGTTAATAGTTTG
CGCAACGTTGTTGCCATTGCTACAGGCATCGTGGTGTCACGCTCGTCGTTTGGTATGGCT
TCATTCAGCTCCGGTTCCCAACGATCAAGGCGAGTTACATGATCCCCCATGTTGTGCAAA
AAAGCGGTTAGCTCCTTCGGTCCTCCGATCGTTGTCAGAAGTAAGTTGGCCGCAGTGTTA
TCACTCATGGTTATGGCAGCACTGCATAATTCTCTTACTGTCATGCCATCCGTAAGATGC
TTTTCTGTGACTGGTGAGTACTCAACCAAGTCATTCTGAGAATAGTGTATGCGGCGACCG
AGTTGCTCTTGCCCGGCGTCAATACGGGATAATACCGCGCCACATAGCAGAACTTTAAAA
GTGCTCATCATTGGAAAACGTTCTTCGGGGCGAAAACTCTCAAGGATCTTACCGCTGTTG
AGATCCAGTTCGATGTAACCCACTCGTGCACCCAACTGATCTTCAGCATCTTTTACTTTC
ACCAGCGTTTCTGGGTGAGCAAAAACAGGAAGGCAAAATGCCGCAAAAAAGGGAATAAGG
GCGACACGGAAATGTTGAATACTCATACTCTTCCTTTTTCAATATTATTGAAGCATTTAT
CAGGGTTATTGTCTCATGAGCGGATACATATTTGAATGTATTTAGAAAAATAAACAAATA
GGGGTTCCGCGCACATTTCCCCGAAAAGTGCCACCTGACGTCTAAGAAACCATTATTATC
ATGACATTAACCTATAAAAATAGGCGTATCACGAGGCCCTTTCGTC`,
  },
  m13f: {
    name: 'M13 forward sequencing primer (17-mer)',
    kind: 'dna',
    seq: `>M13 forward (-20)
GTAAAACGACGGCCAGT`,
  },
  insert: {
    name: 'A short insert with EcoRI and BamHI sites',
    kind: 'dna',
    seq: `>synthetic insert
GAATTCATGAAAGCTCTGATTGTTCTGGGCCTGGTTCTGCTGAGCGTTACCGTTCAGGGC
AAAGTTTTTGAACGTTGCGAACTGGCTCGTACCCTGAAACGTCTGGGCATGGATGGATCC`,
  },
  ubiquitin: {
    name: 'Human ubiquitin (protein)',
    kind: 'protein',
    seq: `>ubiquitin
MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYN
IQKESTLHLVLRLRGG`,
  },
  insulinA: {
    name: 'Insulin A chain (protein)',
    kind: 'protein',
    seq: `>insulin A chain
GIVEQCCTSICSLYQLENYCN`,
  },
}

const OPTIONS = (kind) =>
  Object.entries(EXAMPLES)
    .filter(([, e]) => !kind || e.kind === kind)
    .map(([k, e]) => ({value: k, label: e.name}))

/** Paste or upload a sequence; gives back the cleaned letters and what kind they look like. */
export function useSequence(initial = 'hbb', { kind } = {}) {
  const [text, setText] = useState(EXAMPLES[initial] ? EXAMPLES[initial].seq : '')
  const [error, setError] = useState('')
  const parsed = useMemo(() => {
    const { seq, name } = cleanSequence(text)
    return { seq, name, kind: guessKind(seq), stats: composition(seq) }
  }, [text])
  return { text, setText, error, setError, kind, ...parsed, options: OPTIONS(kind) }
}

export function SequenceInput({ state, label = 'Sequence (plain or FASTA)', rows = 8, hint }) {
  const { text, setText, error, setError, options } = state
  const [example, setExample] = useState('')
  async function onFile(e) {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    if (f.size > 5e6) { setError('That file is over 5 MB. Paste the sequence instead.'); return }
    try { setText(await f.text()); setError('') } catch { setError('That file could not be read.') }
  }
  return (
    <div className="qt-struct">
      <div className="qt-row">
        <Select label="Start from an example" placeholder="Choose an example…" options={options} value={example}
          onValueChange={(v) => { setExample(v); if (EXAMPLES[v]) { setText(EXAMPLES[v].seq); setError('') } }} />
        <FileInput label="Or upload a file" buttonLabel="Upload file" accept=".txt,.fa,.fasta,.fsa,.seq,.text" onChange={onFile} />
      </div>
      <TextField label={label} hint={hint || 'Everything runs in your browser: nothing you paste is sent anywhere.'}
        multiline rows={rows} spellCheck={false} inputClassName="qt-mono" value={text} onChange={(e) => setText(e.target.value)} />
      {error && <Notice tone="danger">{error}</Notice>}
    </div>
  )
}

/** Break a sequence into blocks for display: 60 letters a line, numbered. */
export function wrapSequence(seq = '', width = 60, numbered = true) {
  const out = []
  for (let i = 0; i < seq.length; i += width) {
    const line = seq.slice(i, i + width)
    out.push(numbered ? `${String(i + 1).padStart(String(seq.length).length, ' ')}  ${line}` : line)
  }
  return out.join('\n')
}

export const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`
export const fix = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')
