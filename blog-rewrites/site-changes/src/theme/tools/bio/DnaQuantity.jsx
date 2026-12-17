// Mass, moles and copy number for DNA and RNA, and concentration from an A260 reading.
import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Select } from '@/design-system'
import { Num, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, fix } from './parts.jsx'
import { AVG_MASS, OD_FACTOR, fromOd260, nucleicMass, oligoExtinction, quantity } from './seq.js'

const KINDS = [
  { value: 'dsDNA', label: 'Double-stranded DNA' },
  { value: 'ssDNA', label: 'Single-stranded DNA or an oligo' },
  { value: 'RNA', label: 'RNA' },
]

const sci = (x) => {
  if (!Number.isFinite(x) || x === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(x)))
  return `${(x / 10 ** e).toFixed(2)} × 10^${e}`
}

export default function DnaQuantity() {
  const state = useSequence('insert')
  const [mode, setMode] = useState('length')
  const [kind, setKind] = useState('dsDNA')
  const [length, setLength] = useState('1000')
  const [ng, setNg] = useState('1000')
  const [volume, setVolume] = useState('50')
  const [a260, setA260] = useState('0.85')
  const [dilution, setDilution] = useState('50')

  const mw = useMemo(
    () => nucleicMass(mode === 'sequence' ? { seq: state.seq, kind } : { length: Number(length) || 0, kind }),
    [mode, state.seq, length, kind]
  )
  const q = useMemo(() => quantity({ mw: mw.mw, ng: Number(ng) || 0, volumeUl: Number(volume) || null }), [mw, ng, volume])
  const od = fromOd260({ a260: Number(a260) || 0, kind, dilution: Number(dilution) || 1 })
  const ext = mode === 'sequence' && state.seq ? oligoExtinction(state.seq) : null

  return (
    <div className="qt-tool">
      <Panel title="What you have">
        <div className="qt-row">
          <Select label="Nucleic acid" options={KINDS} value={kind} onValueChange={setKind} />
        </div>
        <SegmentedToggle
          label="Start from"
          options={[{ value: 'length', label: 'A length' }, { value: 'sequence', label: 'A sequence' }]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'length' ? (
          <div className="qt-row is-tight">
            <Num label={kind === 'dsDNA' ? 'Length (bp)' : 'Length (bases)'} value={length} onChange={setLength} min="1" step="1" />
          </div>
        ) : (
          <SequenceInput state={state} rows={5} label="Sequence" />
        )}
        <Results
          items={[
            { label: 'Molecular weight', value: `${sci(mw.mw)} g/mol`, hint: mw.fromSequence ? 'summed base by base from your sequence' : `${AVG_MASS[kind]} g/mol per ${kind === 'dsDNA' ? 'base pair' : 'base'}, the usual rule of thumb` },
            { label: kind === 'dsDNA' ? 'Length' : 'Length', value: `${mw.length} ${kind === 'dsDNA' ? 'bp' : 'bases'}` },
            ext ? { label: 'ε260', value: `${sci(ext)} M⁻¹cm⁻¹`, hint: 'sum of the free nucleotides; the true value is 5–10% lower' } : null,
          ]}
        />
      </Panel>

      <Panel title="Mass, moles and copies">
        <div className="qt-row is-tight">
          <Num label="Amount (ng)" value={ng} onChange={setNg} min="0" />
          <Num label="Volume (µL)" value={volume} onChange={setVolume} min="0" optional />
        </div>
        {q && (
          <Results
            items={[
              { label: 'Moles', value: `${fix(q.pmol, 3)} pmol`, hint: `${fix(q.fmol, 1)} fmol` },
              { label: 'Copies', value: `${sci(q.copies)} molecules` },
              { label: 'Concentration', value: q.ngPerUl ? `${fix(q.ngPerUl, 1)} ng/µL` : '—' },
              { label: 'Molar concentration', value: q.nM ? `${fix(q.nM, 2)} nM` : '—' },
            ]}
          />
        )}
        <p className="qt-dim">
          Moles come straight from mass ÷ molecular weight, and copies from Avogadro's number. One microgram of a 1 kb
          double-stranded fragment is about 1.5 pmol, which is the figure most protocols quote.
        </p>
      </Panel>

      <Panel title="Concentration from an A260 reading">
        <div className="qt-row is-tight">
          <Num label="A260" value={a260} onChange={setA260} min="0" />
          <Num label="Dilution factor" value={dilution} onChange={setDilution} min="1" />
        </div>
        <Results
          items={[
            { label: 'Concentration', value: `${fix(od.ngPerUl, 1)} ng/µL`, hint: `A260 of 1 = ${OD_FACTOR[kind]} µg/mL for ${kind}` },
            { label: 'In µg/mL', value: fix(od.ugPerMl, 1) },
            q && od.ngPerUl ? { label: 'Molar concentration', value: `${fix((od.ngPerUl * 1000) / mw.mw * 1000, 2)} nM` } : null,
          ]}
        />
        <Notice tone="info">
          These are the standard conversion factors for a 1 cm path length. For a short oligo, use its own ε260 instead:
          the 33 µg/mL rule can be out by a fifth either way.
        </Notice>
      </Panel>
    </div>
  )
}
