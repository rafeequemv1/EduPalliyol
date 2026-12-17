// Reverse complement, complement, reverse and the RNA transcript of a pasted sequence.
import { useState } from 'react'
import { Notice, SegmentedToggle } from '@/design-system'
import { Panel, CodeOut, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, wrapSequence, pct } from './parts.jsx'
import { complement, reverse, reverseComplement } from './seq.js'

const FORMS = [
  { value: 'revcomp', label: 'Reverse complement' },
  { value: 'comp', label: 'Complement' },
  { value: 'rev', label: 'Reverse' },
  { value: 'rna', label: 'RNA transcript' },
]

export default function RevComp() {
  const state = useSequence('insert')
  const [form, setForm] = useState('revcomp')
  const [wrapped, setWrapped] = useState(true)
  const { seq, name, stats, kind } = state
  const isRna = kind === 'rna'

  const out =
    !seq ? ''
      : form === 'revcomp' ? reverseComplement(seq, isRna)
      : form === 'comp' ? complement(seq, isRna)
      : form === 'rev' ? reverse(seq)
      : seq.replace(/T/g, 'U')

  const header = `${name || 'sequence'} | ${FORMS.find((f) => f.value === form).label.toLowerCase()}`

  return (
    <div className="qt-tool">
      <Panel title="Your sequence">
        <SequenceInput state={state} />
        {seq && kind === 'protein' && (
          <Notice tone="warning">That looks like a protein sequence. Reverse complement only means something for DNA or RNA.</Notice>
        )}
      </Panel>

      {seq && (
        <Panel title="Result">
          <SegmentedToggle label="What to show" options={FORMS} value={form} onChange={setForm} />
          <Results
            items={[
              { label: 'Length', value: `${stats.length} ${isRna ? 'bases' : 'bp'}` },
              { label: 'GC content', value: pct(stats.gc) },
              { label: 'A / T / G / C', value: `${stats.a} / ${stats.t} / ${stats.g} / ${stats.c}` },
              stats.other ? { label: 'Other letters', value: stats.other, hint: 'Ambiguity codes or gaps' } : null,
            ]}
          />
          <SegmentedToggle
            label="Layout"
            options={[{ value: 'wrapped', label: '60 per line, numbered' }, { value: 'plain', label: 'One line' }]}
            value={wrapped ? 'wrapped' : 'plain'}
            onChange={(v) => setWrapped(v === 'wrapped')}
          />
          <CodeOut
            title={FORMS.find((f) => f.value === form).label}
            text={wrapped ? wrapSequence(out) : out}
            filename="sequence.txt"
            note="5' to 3', the way you would order it."
          />
          <CodeOut title="As FASTA" text={`>${header}\n${wrapSequence(out, 60, false)}`} filename="sequence.fasta" />
        </Panel>
      )}
    </div>
  )
}
