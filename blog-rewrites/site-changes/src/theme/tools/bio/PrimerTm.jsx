// Melting temperature of one or two primers, by nearest-neighbour thermodynamics.
import { useMemo, useState } from 'react'
import { Notice, TextField } from '@/design-system'
import { Num, Panel, Results } from '../qe/parts.jsx'
import { pct, fix } from './parts.jsx'
import { tmGc, tmNearestNeighbour, tmWallace } from './seq.js'

const clean = (s) => String(s).toUpperCase().replace(/[^ACGTU]/g, '').replace(/U/g, 'T')

function PrimerRow({ label, value, onChange, conditions }) {
  const seq = clean(value)
  const r = seq.length >= 2 ? tmNearestNeighbour(seq, conditions) : null
  return (
    <div className="qt-field">
      <TextField label={label} value={value} onChange={(e) => onChange(e.target.value)} inputClassName="qt-mono" spellCheck={false}
        hint={seq.length ? `${seq.length} bases, ${pct(r ? r.gc : 0)} GC` : "5' to 3'"} />
      {r && (
        <Results
          items={[
            { label: 'Tm (nearest neighbour)', value: `${fix(r.tm, 1)} °C`, hint: `at ${fix(r.naEq, 0)} mM Na⁺ equivalent` },
            { label: 'Suggested annealing', value: `${fix(r.tm - 5, 1)} °C`, hint: 'Tm − 5 °C, a usual starting point' },
            { label: 'ΔH°', value: `${fix(r.dH, 1)} kcal/mol` },
            { label: 'ΔS°', value: `${fix(r.dSsalt, 1)} cal/(mol·K)`, hint: 'salt corrected' },
            r.length <= 20 ? { label: 'Wallace rule', value: `${tmWallace(seq)} °C`, hint: '2(A+T) + 4(G+C)' } : null,
            r.length > 50 ? { label: 'GC rule', value: `${fix(tmGc(seq), 1)} °C` } : null,
          ]}
        />
      )}
      {r && r.selfComp && <Notice tone="warning">This oligo is self-complementary, so it will pair with itself. The Tm shown uses the self-complementary correction.</Notice>}
      {seq.length > 0 && seq.length < 15 && <Notice tone="info">Under 15 bases, a primer binds weakly and the nearest-neighbour value becomes less reliable.</Notice>}
    </div>
  )
}

export default function PrimerTm() {
  const [fwd, setFwd] = useState('ACGTGACTTAGCCTAGGACT')
  const [rev, setRev] = useState('GCTAGCTTACGGATCCATTG')
  const [primerNM, setPrimerNM] = useState('250')
  const [naMM, setNaMM] = useState('50')
  const [kMM, setKMM] = useState('0')
  const [mgMM, setMgMM] = useState('1.5')
  const [dntpMM, setDntpMM] = useState('0.2')

  const conditions = useMemo(
    () => ({
      primerNM: Number(primerNM) || 0,
      naMM: Number(naMM) || 0,
      kMM: Number(kMM) || 0,
      mgMM: Number(mgMM) || 0,
      dntpMM: Number(dntpMM) || 0,
    }),
    [primerNM, naMM, kMM, mgMM, dntpMM]
  )

  const a = clean(fwd).length >= 2 ? tmNearestNeighbour(clean(fwd), conditions) : null
  const b = clean(rev).length >= 2 ? tmNearestNeighbour(clean(rev), conditions) : null
  const gap = a && b ? Math.abs(a.tm - b.tm) : null

  return (
    <div className="qt-tool">
      <Panel title="Reaction conditions">
        <div className="qt-row is-tight">
          <Num label="Primer (nM)" value={primerNM} onChange={setPrimerNM} min="1" />
          <Num label="Na⁺ (mM)" value={naMM} onChange={setNaMM} min="0" />
          <Num label="K⁺ (mM)" value={kMM} onChange={setKMM} min="0" />
          <Num label="Mg²⁺ (mM)" value={mgMM} onChange={setMgMM} min="0" />
          <Num label="dNTPs (mM)" value={dntpMM} onChange={setDntpMM} min="0" />
        </div>
        <p className="qt-dim">
          A standard PCR is about 250 nM primer, 50 mM K⁺, 1.5 mM Mg²⁺ and 0.2 mM dNTPs. Magnesium that is not bound by
          dNTPs is folded in as extra monovalent salt, so changing either moves the Tm.
        </p>
      </Panel>

      <Panel title="Forward primer">
        <PrimerRow label="Forward primer (5' → 3')" value={fwd} onChange={setFwd} conditions={conditions} />
      </Panel>
      <Panel title="Reverse primer">
        <PrimerRow label="Reverse primer (5' → 3')" value={rev} onChange={setRev} conditions={conditions} />
      </Panel>

      {gap !== null && (
        <Panel title="The pair">
          <Results
            items={[
              { label: 'Difference in Tm', value: `${fix(gap, 1)} °C` },
              { label: 'Suggested annealing', value: `${fix(Math.min(a.tm, b.tm) - 5, 1)} °C`, hint: 'five degrees below the lower Tm' },
            ]}
          />
          {gap > 5
            ? <Notice tone="warning">The two primers differ by more than 5 °C. One will bind much better than the other at any annealing temperature — trim the longer one or redesign it.</Notice>
            : <Notice tone="success">The two Tm values are within 5 °C of each other, which is what you want in a pair.</Notice>}
        </Panel>
      )}

      <Panel title="How this is worked out">
        <p className="qt-dim">
          Nearest-neighbour thermodynamics from SantaLucia (1998): ΔH° and ΔS° are summed over each overlapping pair of
          bases, with an initiation term for each end, and Tm = ΔH° / (ΔS° + R ln(C/4)). The salt correction is
          ΔS°[Na⁺] = ΔS° + 0.368 (N − 1) ln[Na⁺]. This is the same method primer design tools use, so the numbers should
          match them within a degree.
        </p>
      </Panel>
    </div>
  )
}
