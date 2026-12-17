// Translate DNA or RNA in any frame, show all six frames, and find open reading frames.
import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Select, Table } from '@/design-system'
import { Panel, CodeOut, Num, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, wrapSequence } from './parts.jsx'
import { GENETIC_CODES, findOrfs, sixFrames, translate } from './seq.js'

const CODE_OPTIONS = Object.entries(GENETIC_CODES).map(([value, c]) => ({ value, label: c.name }))

export default function Translate() {
  const state = useSequence('hbb')
  const [code, setCode] = useState('standard')
  const [mode, setMode] = useState('frames')
  const [minAa, setMinAa] = useState('30')
  const { seq, name, kind } = state

  const frames = useMemo(() => (seq ? sixFrames(seq, { code }) : []), [seq, code])
  const orfs = useMemo(
    () => (seq ? findOrfs(seq, { code, minAa: Math.max(1, Number(minAa) || 1) }).slice(0, 50) : []),
    [seq, code, minAa]
  )
  const first = seq ? translate(seq, { code }) : ''

  return (
    <div className="qt-tool">
      <Panel title="Your sequence">
        <SequenceInput state={state} />
        <div className="qt-row">
          <Select label="Genetic code" options={CODE_OPTIONS} value={code} onValueChange={setCode} />
        </div>
        {seq && kind === 'protein' && <Notice tone="warning">That looks like a protein already. Paste DNA or RNA to translate it.</Notice>}
      </Panel>

      {seq && (
        <Panel title="Translation">
          <SegmentedToggle
            label="What to show"
            options={[{ value: 'frames', label: 'All six frames' }, { value: 'orf', label: 'Open reading frames' }]}
            value={mode}
            onChange={setMode}
          />

          {mode === 'frames' ? (
            <>
              <Results
                items={[
                  { label: 'Sequence length', value: `${seq.length} nt` },
                  { label: 'Frame +1 protein', value: `${first.replace(/\*/g, '').length} aa` },
                  { label: 'Stops in frame +1', value: (first.match(/\*/g) || []).length },
                ]}
              />
              {frames.map((f) => (
                <CodeOut
                  key={f.frame}
                  title={`Frame ${f.frame > 0 ? '+' : ''}${f.frame} (${f.strand} strand)`}
                  text={wrapSequence(f.protein, 60, false)}
                  filename={`frame${f.frame}.txt`}
                  note={`${f.protein.replace(/\*/g, '').length} amino acids, ${(f.protein.match(/\*/g) || []).length} stop codons`}
                />
              ))}
            </>
          ) : (
            <>
              <div className="qt-row is-tight">
                <Num label="Shortest protein to report (aa)" value={minAa} onChange={setMinAa} min="1" step="1" />
              </div>
              {orfs.length ? (
                <>
                  <Table label="Open reading frames">
                    <thead>
                      <tr><th>#</th><th>Strand</th><th>Frame</th><th>Start</th><th>End</th><th>Length (nt)</th><th>Protein (aa)</th><th>Starts with</th></tr>
                    </thead>
                    <tbody>
                      {orfs.map((o, i) => (
                        <tr key={`${o.strand}${o.start}${o.end}`} className={i === 0 ? 'is-highlight' : undefined}>
                          <td>{i + 1}</td><td>{o.strand}</td><td>{o.frame > 0 ? `+${o.frame}` : o.frame}</td>
                          <td>{o.start}</td><td>{o.end}</td><td>{o.length}</td><td>{o.aa}</td>
                          <td className="qt-mono">{o.protein.slice(0, 12)}…</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  <CodeOut
                    title="The longest reading frame"
                    text={`>${name || 'orf'} ${orfs[0].strand} strand, ${orfs[0].start}-${orfs[0].end}, ${orfs[0].aa} aa\n${wrapSequence(orfs[0].protein, 60, false)}`}
                    filename="orf.fasta"
                  />
                  <CodeOut
                    title="Every reading frame as FASTA"
                    text={orfs.map((o, i) => `>orf${i + 1} ${o.strand}strand ${o.start}-${o.end} ${o.aa}aa\n${wrapSequence(o.protein, 60, false)}`).join('\n')}
                    filename="orfs.fasta"
                  />
                </>
              ) : (
                <Notice tone="info">No reading frame of at least {minAa} amino acids. Lower the limit, or check that you pasted the right strand — both strands are searched.</Notice>
              )}
            </>
          )}
        </Panel>
      )}
    </div>
  )
}
