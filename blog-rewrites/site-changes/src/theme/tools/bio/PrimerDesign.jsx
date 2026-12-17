// Primer design: pick a forward and reverse primer for a region of a template, with the Tm, the
// amplicon and every warning a design checklist would raise.
import { useMemo, useState } from 'react'
import { Notice, Select, Table, TextField } from '@/design-system'
import { CodeOut, Num, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, fix, pct } from './parts.jsx'
import { designPrimers, TAILS } from './primer.js'
import { reverseComplement } from './seq.js'

export default function PrimerDesign() {
  const state = useSequence('hbb')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [minLength, setMinLength] = useState('18')
  const [maxLength, setMaxLength] = useState('25')
  const [tmOpt, setTmOpt] = useState('60')
  const [tmMin, setTmMin] = useState('55')
  const [tmMax, setTmMax] = useState('65')
  const [naMm, setNaMm] = useState('50')
  const [mgMm, setMgMm] = useState('1.5')
  const [primerNm, setPrimerNm] = useState('250')
  const [fwdTail, setFwdTail] = useState('')
  const [revTail, setRevTail] = useState('')
  const [picked, setPicked] = useState(0)

  const result = useMemo(() => {
    if (!state.seq) return null
    return designPrimers(state.text, {
      start: Number(start) || 1,
      end: Number(end) || 0,
      minLength: Number(minLength) || 18,
      maxLength: Number(maxLength) || 25,
      tmOpt: Number(tmOpt) || 60,
      tmMin: Number(tmMin) || 55,
      tmMax: Number(tmMax) || 65,
      naMm: Number(naMm) || 50,
      mgMm: Number(mgMm) || 0,
      primerNm: Number(primerNm) || 250,
      fwdTail, revTail,
      pairs: 5,
    })
  }, [state.text, state.seq, start, end, minLength, maxLength, tmOpt, tmMin, tmMax, naMm, mgMm, primerNm, fwdTail, revTail])

  const pair = result && result.pairs[Math.min(picked, result.pairs.length - 1)]

  return (
    <div className="qt-tool">
      <Panel title="Your template">
        <SequenceInput state={state} label="Template DNA (plain or FASTA)" />
        <div className="qt-row">
          <Num label="Amplify from (base)" value={start} onChange={setStart} hint="Blank starts at base 1" optional min={1} />
          <Num label="Amplify to (base)" value={end} onChange={setEnd} hint="Blank runs to the end" optional min={1} />
        </div>
        <div className="qt-row is-tight">
          <Num label="Shortest primer" value={minLength} onChange={setMinLength} min={12} />
          <Num label="Longest primer" value={maxLength} onChange={setMaxLength} min={14} />
          <Num label="Target Tm (°C)" value={tmOpt} onChange={setTmOpt} />
          <Num label="Lowest Tm" value={tmMin} onChange={setTmMin} />
          <Num label="Highest Tm" value={tmMax} onChange={setTmMax} />
        </div>
        <div className="qt-row is-tight">
          <Num label="Primer (nM)" value={primerNm} onChange={setPrimerNm} min={1} />
          <Num label="Na⁺ or K⁺ (mM)" value={naMm} onChange={setNaMm} min={0} />
          <Num label="Mg²⁺ (mM)" value={mgMm} onChange={setMgMm} min={0} />
        </div>
        <div className="qt-row">
          <Select label="Forward primer tail" value={fwdTail} onValueChange={setFwdTail} options={TAILS} />
          <Select label="Reverse primer tail" value={revTail} onValueChange={setRevTail} options={TAILS} />
        </div>
      </Panel>

      {result && result.error && <Notice tone="warning">{result.error}</Notice>}

      {result && result.pairs.length > 0 && (
        <Panel title="Primer pairs">
          <Table label="The best pairs">
            <thead>
              <tr><th /><th>Forward</th><th>Tm</th><th>Reverse</th><th>Tm</th><th>ΔTm</th><th>Product</th><th>Ta</th></tr>
            </thead>
            <tbody>
              {result.pairs.map((p, i) => (
                <tr key={i} onClick={() => setPicked(i)} className={i === picked ? 'qt-pickrow is-picked' : 'qt-pickrow'}>
                  <td>{i + 1}</td>
                  <td className="qt-mono">{p.forward.seq}</td>
                  <td>{fix(p.forward.tm, 1)}</td>
                  <td className="qt-mono">{p.reverse.seq}</td>
                  <td>{fix(p.reverse.tm, 1)}</td>
                  <td>{fix(p.deltaTm, 1)}</td>
                  <td>{p.productLength} bp</td>
                  <td>{fix(p.annealing, 0)} °C</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="qt-dim">Click a row to see it in full below.</p>
        </Panel>
      )}

      {pair && (
        <Panel title={`Pair ${Math.min(picked, result.pairs.length - 1) + 1} in full`}>
          <Results
            items={[
              { label: 'Product', value: `${pair.productLength} bp`, hint: `bases ${pair.from}–${pair.to}` },
              { label: 'Product GC', value: pct(pair.productGc) },
              { label: 'Annealing temperature', value: `${fix(pair.annealing, 0)} °C`, hint: 'The cooler primer, less 5 °C' },
              { label: 'ΔTm of the pair', value: `${fix(pair.deltaTm, 1)} °C`, hint: 'Under 2 °C is comfortable' },
              { label: 'Cross-dimer', value: `${fix(pair.crossDimer, 1)} kcal/mol`, hint: 'ΔG at 37 °C; above −8 is fine' },
            ]}
          />

          <Table label="Each primer">
            <thead><tr><th /><th>Sequence 5′→3′</th><th>Length</th><th>GC</th><th>Tm</th><th>Position</th><th>Hairpin</th><th>Self-dimer</th></tr></thead>
            <tbody>
              {[['Forward', pair.forward], ['Reverse', pair.reverse]].map(([label, p]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td className="qt-mono">{p.seq}</td>
                  <td>{p.length}</td>
                  <td>{pct(p.gc, 0)}</td>
                  <td>{fix(p.tm, 1)} °C</td>
                  <td>{p.start}–{p.end}</td>
                  <td>{p.hairpin ? `${fix(p.hairpin, 1)}` : 'none'}</td>
                  <td>{fix(p.selfDimer, 1)}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          {[['Forward', pair.forward], ['Reverse', pair.reverse]].map(([label, p]) =>
            p.warnings.length ? (
              <Notice key={label} tone="warning">
                {label} primer: {p.warnings.join('; ')}.
              </Notice>
            ) : null
          )}

          {(fwdTail || revTail) && (
            <Results
              items={[
                { label: 'Forward, with its tail', value: pair.fwdOrder, hint: 'What to order' },
                { label: 'Reverse, with its tail', value: pair.revOrder, hint: 'What to order' },
              ]}
            />
          )}

          <CodeOut
            title="Order sheet"
            text={[
              `# Primers for ${state.name || 'template'} (${result.length} bp)`,
              `# Product ${pair.productLength} bp, bases ${pair.from}-${pair.to}`,
              `# Annealing temperature ${pair.annealing.toFixed(0)} C`,
              'name\tsequence_5_to_3\tlength\ttm_C\tgc_percent',
              `fwd\t${pair.fwdOrder}\t${pair.fwdOrder.length}\t${pair.forward.tm.toFixed(1)}\t${(pair.forward.gc * 100).toFixed(0)}`,
              `rev\t${pair.revOrder}\t${pair.revOrder.length}\t${pair.reverse.tm.toFixed(1)}\t${(pair.reverse.gc * 100).toFixed(0)}`,
            ].join('\n')}
            filename="primers.tsv"
          />

          <CodeOut
            title="The amplicon"
            text={`>${state.name || 'amplicon'} ${pair.from}-${pair.to} (${pair.productLength} bp)\n${wrap(pair.product)}`}
            filename="amplicon.fasta"
            note="The forward primer is the first bases of this; the reverse primer is the reverse complement of the last bases."
          />

          <CodeOut
            title="Cross-dimer check"
            text={`forward 5'-${pair.crossDimerView.a}-3'\nreverse 3'-${pair.crossDimerView.b}-5'\nΔG37 = ${pair.crossDimer.toFixed(1)} kcal/mol`}
            filename="cross-dimer.txt"
            note="Lower case marks bases that do not pair. A 3′ end buried in a dimer is the one that really costs you yield."
          />
        </Panel>
      )}

      {result && !result.error && !result.pairs.length && (
        <Notice tone="warning">
          No pair met those rules. Widen the Tm range, allow longer primers, or move the region you want to amplify.
        </Notice>
      )}
    </div>
  )
}

const wrap = (s, w = 60) => {
  const out = []
  for (let i = 0; i < s.length; i += w) out.push(s.slice(i, i + w))
  return out.join('\n')
}
