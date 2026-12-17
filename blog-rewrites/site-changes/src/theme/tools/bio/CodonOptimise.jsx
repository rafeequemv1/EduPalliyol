// Codon optimisation: write a coding sequence for a host, keep rare codons and restriction sites
// out, and compare the codon usage of what you started with against the host.
import { useMemo, useState } from 'react'
import { Checkbox, Notice, SegmentedToggle, Select, Table } from '@/design-system'
import { CodeOut, Num, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, pct, fix } from './parts.jsx'
import { HOSTS, optimise, cai, usageTable, gcStats, COMMON_SITES, AA_OF } from './codon.js'
import { translate } from './seq.js'

const STRATEGIES = [
  { value: 'balanced', label: 'Balanced' },
  { value: 'best', label: 'Only the best codon' },
  { value: 'sampled', label: 'Match the host distribution' },
]

export default function CodonOptimise() {
  const state = useSequence('ubiquitin')
  const [host, setHost] = useState('e_coli')
  const [strategy, setStrategy] = useState('balanced')
  const [minUsage, setMinUsage] = useState('0.1')
  const [avoidRuns, setAvoidRuns] = useState('6')
  const [avoid, setAvoid] = useState(['EcoRI', 'BamHI', 'HindIII', 'XhoI', 'NdeI'])

  const input = state.seq
  const isDna = /^[ACGTUN]+$/i.test(input) && input.length >= 6
  const protein = useMemo(() => {
    if (!input) return ''
    return isDna ? translate(input.toUpperCase().replace(/U/g, 'T')) : input.toUpperCase().replace(/[^A-Z*]/g, '')
  }, [input, isDna])

  const result = useMemo(() => {
    if (!protein) return null
    return optimise(protein, {
      host, strategy,
      minUsage: Number(minUsage) || 0,
      avoidRuns: Number(avoidRuns) || 0,
      avoid,
    })
  }, [protein, host, strategy, minUsage, avoidRuns, avoid])

  const before = isDna ? input.toUpperCase().replace(/U/g, 'T') : ''
  const rows = useMemo(() => (result ? usageTable(result.dna, host) : []), [result, host])
  const toggleSite = (name) => setAvoid((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]))

  return (
    <div className="qt-tool">
      <Panel title="Your protein or gene">
        <SequenceInput state={state} label="Protein sequence, or the coding DNA to re-code" />
        {protein && (
          <Notice tone="info">
            {isDna
              ? `Read as a coding sequence: ${protein.length} amino acids, translated in frame 1.`
              : `Read as a protein: ${protein.length} amino acids.`}
          </Notice>
        )}
        {protein.includes('*') && protein.indexOf('*') < protein.length - 1 && (
          <Notice tone="warning">There is a stop codon in the middle of this sequence. If you pasted DNA, check the reading frame.</Notice>
        )}
      </Panel>

      <Panel title="How to write it">
        <div className="qt-row">
          <Select label="Expression host" value={host} onValueChange={setHost}
            options={HOSTS.map((h) => ({ value: h.key, label: h.name }))} />
          <SegmentedToggle label="Strategy" options={STRATEGIES} value={strategy} onChange={setStrategy} />
        </div>
        <div className="qt-row is-tight">
          <Num label="Drop codons below this share of the best" value={minUsage} onChange={setMinUsage} min={0} step="0.05"
            hint="0.1 keeps out the genuinely rare ones" />
          <Num label="Break runs longer than" value={avoidRuns} onChange={setAvoidRuns} min={0} hint="Identical bases in a row" />
        </div>
        <p className="qt-dim">Restriction sites to design out — a site is removed from both strands:</p>
        <div className="qt-chips">
          {COMMON_SITES.map((name) => (
            <Checkbox key={name} label={name} checked={avoid.includes(name)} onChange={() => toggleSite(name)} />
          ))}
        </div>
      </Panel>

      {result && (
        <Panel title="The optimised sequence">
          <Results
            items={[
              { label: 'Length', value: `${result.dna.length} bp`, hint: `${result.protein.length} codons` },
              { label: 'CAI for this host', value: fix(result.cai, 3), hint: '1.00 is every favourite codon' },
              { label: 'GC content', value: pct(result.gc) },
              { label: 'GC at the third position', value: pct(result.gc3) },
              { label: 'Longest run of one base', value: result.longestRun },
              before ? { label: 'CAI before', value: fix(cai(before, host), 3), hint: 'The sequence you pasted' } : null,
            ]}
          />
          {result.remainingSites.length > 0 && (
            <Notice tone="warning">
              These sites could not be removed: {result.remainingSites.join(', ')}. The protein sequence itself forces them —
              change the restriction site you clone with instead.
            </Notice>
          )}
          {!result.remainingSites.length && avoid.length > 0 && (
            <Notice tone="success">None of the {avoid.length} chosen sites appear, on either strand.</Notice>
          )}
          <CodeOut
            title={`Coding sequence for ${result.host}`}
            text={`>${state.name || 'optimised'} codon optimised for ${result.host}\n${wrap(result.dna)}`}
            filename="optimised.fasta"
            note="Check the reading frame, add your own start codon and stop codon if the protein did not carry them, then add cloning tails."
          />
          <CodeOut title="Protein it codes for" text={`>${state.name || 'protein'}\n${wrap(translate(result.dna))}`} filename="protein.fasta"
            note="Translated back from the sequence above: it must match the protein you started with." />
        </Panel>
      )}

      {result && (
        <Panel title="Codon by codon">
          <p className="qt-dim">
            How often each codon is used in the optimised sequence, beside how often {HOSTS.find((h) => h.key === host).name} uses it.
            w is the relative adaptiveness: 1 is the host's favourite codon for that amino acid.
          </p>
          <Table label="Codon usage">
            <thead><tr><th>Codon</th><th>Amino acid</th><th>Used</th><th>Share</th><th>Host</th><th>w</th></tr></thead>
            <tbody>
              {rows.filter((r) => r.count > 0).sort((a, b) => a.aa.localeCompare(b.aa) || b.count - a.count).map((r) => (
                <tr key={r.codon}>
                  <td className="qt-mono">{r.codon}</td>
                  <td>{r.aa === '*' ? 'stop' : r.aa}</td>
                  <td>{r.count}</td>
                  <td>{pct(r.fraction, 0)}</td>
                  <td>{pct(r.hostFraction, 0)}</td>
                  <td>{fix(r.w, 2)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      )}

      {!protein && <Notice tone="info">Paste a protein sequence, or a coding sequence to re-code.</Notice>}
    </div>
  )
}

const wrap = (s, w = 60) => {
  const out = []
  for (let i = 0; i < s.length; i += w) out.push(s.slice(i, i + w))
  return out.join('\n')
}
