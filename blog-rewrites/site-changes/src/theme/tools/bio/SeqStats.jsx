// GC content, base counts and a sliding-window GC plot.
import { useMemo, useState } from 'react'
import { Notice } from '@/design-system'
import { Chart, Num, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, pct, fix } from './parts.jsx'
import { composition, dsDnaMass, ssDnaMass, tmGc, tmWallace, tmNearestNeighbour } from './seq.js'

function windows(seq, size, step) {
  const out = []
  if (seq.length < size) return out
  for (let i = 0; i + size <= seq.length; i += step) {
    out.push([i + size / 2, composition(seq.slice(i, i + size)).gc * 100])
  }
  return out
}

export default function SeqStats() {
  const state = useSequence('hbb')
  const [win, setWin] = useState('50')
  const { seq, stats, kind } = state
  const size = Math.max(5, Math.min(seq.length || 5, Number(win) || 50))
  const step = Math.max(1, Math.round(size / 5))
  const points = useMemo(() => (seq.length > size ? windows(seq, size, step) : []), [seq, size, step])
  const nn = seq.length >= 2 && seq.length <= 60 ? tmNearestNeighbour(seq) : null

  return (
    <div className="qt-tool">
      <Panel title="Your sequence">
        <SequenceInput state={state} />
        {seq && kind === 'protein' && <Notice tone="warning">That looks like a protein. GC content only means something for DNA or RNA.</Notice>}
      </Panel>

      {seq && (
        <Panel title="What is in it">
          <Results
            items={[
              { label: 'Length', value: `${stats.length} ${kind === 'rna' ? 'bases' : 'bp'}` },
              { label: 'GC content', value: pct(stats.gc, 2) },
              { label: 'AT content', value: pct(stats.at, 2) },
              { label: 'GC skew', value: fix(stats.gcSkew, 3), hint: '(G − C) / (G + C)' },
              { label: 'A', value: `${stats.a} (${pct(stats.a / (stats.known || 1))})` },
              { label: kind === 'rna' ? 'U' : 'T', value: `${stats.t} (${pct(stats.t / (stats.known || 1))})` },
              { label: 'G', value: `${stats.g} (${pct(stats.g / (stats.known || 1))})` },
              { label: 'C', value: `${stats.c} (${pct(stats.c / (stats.known || 1))})` },
              stats.other ? { label: 'Ambiguous or other', value: stats.other } : null,
            ]}
          />
          <Results
            items={[
              { label: 'Single strand weight', value: `${(ssDnaMass(seq) / 1000).toFixed(2)} kDa`, hint: `${ssDnaMass(seq).toFixed(0)} g/mol` },
              { label: 'Double strand weight', value: `${(dsDnaMass(seq) / 1000).toFixed(2)} kDa`, hint: `${dsDnaMass(seq).toFixed(0)} g/mol` },
              nn ? { label: 'Melting temperature', value: `${fix(nn.tm, 1)} °C`, hint: 'Nearest neighbour, 250 nM, 50 mM Na⁺' } : null,
              nn && nn.length <= 20 ? { label: 'Wallace rule', value: `${tmWallace(seq)} °C`, hint: '2(A+T) + 4(G+C)' } : null,
              seq.length > 50 ? { label: 'GC rule of thumb', value: `${fix(tmGc(seq), 1)} °C`, hint: 'Chester and Marmur, 50 mM Na⁺' } : null,
            ]}
          />
        </Panel>
      )}

      {points.length > 2 && (
        <Panel title="GC content along the sequence">
          <div className="qt-row is-tight">
            <Num label="Window (bases)" value={win} onChange={setWin} min="5" step="5" />
          </div>
          <Chart
            series={[{ name: `GC% in a ${size} base window`, points }]}
            xLabel="Position (bases)"
            yLabel="GC content (%)"
            hlines={[{ at: stats.gc * 100, label: `whole sequence ${pct(stats.gc)}` }]}
            filename="gc-content"
            height={320}
          />
        </Panel>
      )}
    </div>
  )
}
