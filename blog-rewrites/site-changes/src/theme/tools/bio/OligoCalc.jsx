// The oligo tube calculator: resuspension, dilution, A260 and the extinction coefficient of the
// sequence you actually ordered.
import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Table } from '@/design-system'
import { CodeOut, Num, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, pct, fix } from './parts.jsx'
import { oligo, dilution, masterMix, extinction } from './oligo.js'

const MIX = [
  { name: '10× buffer', perReaction: 2.5 },
  { name: 'dNTPs (10 mM each)', perReaction: 0.5 },
  { name: 'Forward primer (10 µM)', perReaction: 0.5 },
  { name: 'Reverse primer (10 µM)', perReaction: 0.5 },
  { name: 'Polymerase', perReaction: 0.25 },
  { name: 'Water', perReaction: 19.75 },
]

export default function OligoCalc() {
  const state = useSequence('m13f')
  const [rna, setRna] = useState(false)
  const [nmol, setNmol] = useState('25')
  const [stockUm, setStockUm] = useState('100')
  const [workingUm, setWorkingUm] = useState('10')
  const [workingUl, setWorkingUl] = useState('100')
  const [a260, setA260] = useState('')
  const [dil, setDil] = useState('1')
  const [reactions, setReactions] = useState('10')
  const [excess, setExcess] = useState('10')

  const o = useMemo(
    () => oligo(state.text, {
      rna,
      nmol: Number(nmol) || 0,
      stockUm: Number(stockUm) || 0,
      workingUm: Number(workingUm) || 0,
      workingUl: Number(workingUl) || 0,
      a260: Number(a260) || 0,
      dilution: Number(dil) || 1,
    }),
    [state.text, rna, nmol, stockUm, workingUm, workingUl, a260, dil]
  )

  const mix = useMemo(
    () => masterMix(MIX, Number(reactions) || 1, Number(excess) || 0),
    [reactions, excess]
  )

  const long = o && o.length > 60

  return (
    <div className="qt-tool">
      <Panel title="Your oligo">
        <SequenceInput state={state} label="Oligo sequence (plain or FASTA)" />
        <SegmentedToggle label="Type"
          options={[{ value: 'dna', label: 'DNA oligo' }, { value: 'rna', label: 'RNA oligo' }]}
          value={rna ? 'rna' : 'dna'} onChange={(v) => setRna(v === 'rna')} />
        {long && <Notice tone="info">This is longer than a usual primer. The extinction coefficient and weight are still right; the Tm is only meaningful for a primer-length oligo.</Notice>}
      </Panel>

      {o && (
        <Panel title="What is in the tube">
          <Results
            items={[
              { label: 'Length', value: `${o.length} bases` },
              { label: 'GC content', value: pct(o.gc) },
              { label: 'Molecular weight', value: `${fix(o.mw, 1)} g/mol`, hint: 'Single stranded, 5′-OH' },
              { label: 'ε at 260 nm', value: `${o.extinction.toLocaleString()} M⁻¹cm⁻¹`, hint: 'Nearest-neighbour method' },
              { label: 'µg per OD₂₆₀', value: fix(o.fromA260.ugPerOd, 1), hint: 'This oligo, not the 33 ng/µL rule' },
              o.tm ? { label: 'Tm', value: `${fix(o.tm, 1)} °C`, hint: 'Nearest neighbour, 250 nM, 50 mM Na⁺, 1.5 mM Mg²⁺' } : null,
            ]}
          />
        </Panel>
      )}

      {o && (
        <Panel title="Resuspend it">
          <div className="qt-row is-tight">
            <Num label="Amount delivered (nmol)" value={nmol} onChange={setNmol} min={0} hint="From the tube label" />
            <Num label="Stock you want (µM)" value={stockUm} onChange={setStockUm} min={0} />
          </div>
          <Results
            items={[
              { label: 'Buffer to add', value: `${fix(o.stockUl, 1)} µL`, hint: `for ${fix(o.stockUm, 0)} µM` },
              { label: 'That stock is', value: `${fix(o.ngPerUlAtStock, 1)} ng/µL` },
              { label: 'Total mass in the tube', value: `${fix(o.ug, 1)} µg` },
            ]}
          />
          <p className="qt-dim">µM = nmol × 1000 ÷ µL. TE at pH 8 keeps an oligo longer than water does.</p>
        </Panel>
      )}

      {o && (
        <Panel title="Dilute it">
          <div className="qt-row is-tight">
            <Num label="Working concentration (µM)" value={workingUm} onChange={setWorkingUm} min={0} />
            <Num label="Volume you need (µL)" value={workingUl} onChange={setWorkingUl} min={0} />
          </div>
          <Results
            items={[
              { label: 'Take', value: `${fix(o.takeUl, 2)} µL of stock` },
              { label: 'Add', value: `${fix(o.dilutentUl, 2)} µL of water or TE` },
            ]}
          />
          {o.takeUl > 0 && o.takeUl < 1 && (
            <Notice tone="warning">Under 1 µL is hard to pipette accurately. Make an intermediate dilution, or make up a larger volume.</Notice>
          )}
          <p className="qt-dim">C₁V₁ = C₂V₂, with the stock above as C₁.</p>
        </Panel>
      )}

      {o && (
        <Panel title="Read an A260">
          <div className="qt-row is-tight">
            <Num label="A260" value={a260} onChange={setA260} min={0} step="0.001" optional />
            <Num label="Dilution factor" value={dil} onChange={setDil} min={1} hint="1 if you read it neat" />
          </div>
          {Number(a260) > 0 ? (
            <Results
              items={[
                { label: 'Concentration', value: `${fix(o.fromA260.um, 2)} µM` },
                { label: 'Concentration', value: `${fix(o.fromA260.ngPerUl, 1)} ng/µL` },
                { label: 'From ε', value: `${o.extinction.toLocaleString()} M⁻¹cm⁻¹`, hint: 'Beer–Lambert, 1 cm path' },
              ]}
            />
          ) : (
            <p className="qt-dim">Enter a reading to turn it into a concentration for this exact sequence — which is more accurate for a short oligo than the generic 33 ng/µL per A260.</p>
          )}
        </Panel>
      )}

      <Panel title="PCR master mix">
        <div className="qt-row is-tight">
          <Num label="Reactions" value={reactions} onChange={setReactions} min={1} />
          <Num label="Extra (%)" value={excess} onChange={setExcess} min={0} hint="For pipetting loss" />
        </div>
        <Table label="Master mix">
          <thead><tr><th>Component</th><th>Per 25 µL reaction</th><th>For {mix.reactions} reactions</th></tr></thead>
          <tbody>
            {mix.rows.map((r) => (
              <tr key={r.name}><td>{r.name}</td><td>{fix(r.perReaction, 2)} µL</td><td>{fix(r.total, 1)} µL</td></tr>
            ))}
            <tr><td><strong>Total</strong></td><td><strong>{fix(mix.perReaction, 2)} µL</strong></td><td><strong>{fix(mix.total, 1)} µL</strong></td></tr>
          </tbody>
        </Table>
        <p className="qt-dim">Template goes into each tube separately, not into the mix.</p>
      </Panel>

      {o && (
        <CodeOut
          title="The numbers, to keep"
          text={[
            `# ${state.name || 'oligo'}`,
            `sequence        ${o.seq}`,
            `length          ${o.length} bases`,
            `GC              ${(o.gc * 100).toFixed(1)}%`,
            `MW              ${o.mw.toFixed(1)} g/mol`,
            `e260            ${o.extinction} M-1 cm-1`,
            `ug per OD260    ${o.fromA260.ugPerOd.toFixed(1)}`,
            o.tm ? `Tm              ${o.tm.toFixed(1)} C` : '',
            `resuspend       ${o.stockUl.toFixed(1)} uL for ${o.stockUm} uM from ${o.nmol} nmol`,
            `working stock   ${o.takeUl.toFixed(2)} uL + ${o.dilutentUl.toFixed(2)} uL = ${o.workingUl} uL at ${o.workingUm} uM`,
          ].filter(Boolean).join('\n')}
          filename="oligo.txt"
        />
      )}
    </div>
  )
}
