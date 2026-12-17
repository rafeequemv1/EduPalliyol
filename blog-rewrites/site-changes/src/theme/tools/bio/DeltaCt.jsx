// Relative expression from qPCR Ct values: the 2^-ddCt method, and Pfaffl when efficiencies differ.
import { useMemo, useState } from 'react'
import { Notice, SegmentedToggle, Table } from '@/design-system'
import { Num, Panel, Results, CodeOut } from '../qe/parts.jsx'
import { fix } from './parts.jsx'
import { efficiencyFromSlope, relativeExpression, stats } from './seq.js'

const parse = (text) => String(text).split(/[\s,;]+/).map(Number).filter((x) => Number.isFinite(x))

function CtField({ label, value, onChange, hint }) {
  const list = parse(value)
  return (
    <div className="qt-field">
      <Num label={label} value={value} onChange={onChange} step="any" hint={hint} />
      {list.length > 1 && <p className="qt-dim">mean {fix(stats.mean(list), 2)}, SD {fix(stats.sd(list), 3)} ({list.length} replicates)</p>}
    </div>
  )
}

export default function DeltaCt() {
  const [ts, setTs] = useState('25.1, 25.3, 24.9')
  const [rs, setRs] = useState('20.1, 20.0, 19.9')
  const [tc, setTc] = useState('27.0, 27.2, 26.9')
  const [rc, setRc] = useState('20.0, 20.1, 20.0')
  const [method, setMethod] = useState('ddct')
  const [eTarget, setETarget] = useState('100')
  const [eRef, setERef] = useState('100')
  const [slope, setSlope] = useState('-3.32')

  const r = useMemo(
    () =>
      relativeExpression({
        targetSample: parse(ts), refSample: parse(rs), targetControl: parse(tc), refControl: parse(rc),
        method, eTarget: Number(eTarget) || 100, eRef: Number(eRef) || 100,
      }),
    [ts, rs, tc, rc, method, eTarget, eRef]
  )
  const fromCurve = efficiencyFromSlope(Number(slope))

  return (
    <div className="qt-tool">
      <Panel title="Your Ct values">
        <p className="qt-dim">One value per replicate, separated by commas or spaces. The reference gene is your housekeeping gene; the control is the untreated or calibrator sample.</p>
        <div className="qt-row">
          <CtField label="Target gene, treated sample" value={ts} onChange={setTs} />
          <CtField label="Reference gene, treated sample" value={rs} onChange={setRs} />
        </div>
        <div className="qt-row">
          <CtField label="Target gene, control sample" value={tc} onChange={setTc} />
          <CtField label="Reference gene, control sample" value={rc} onChange={setRc} />
        </div>
      </Panel>

      <Panel title="Method">
        <SegmentedToggle
          label="Method"
          options={[{ value: 'ddct', label: '2^−ΔΔCt (Livak)' }, { value: 'pfaffl', label: 'Pfaffl (efficiency corrected)' }]}
          value={method}
          onChange={setMethod}
        />
        {method === 'pfaffl' && (
          <div className="qt-row is-tight">
            <Num label="Target efficiency (%)" value={eTarget} onChange={setETarget} min="0" />
            <Num label="Reference efficiency (%)" value={eRef} onChange={setERef} min="0" />
          </div>
        )}
        <p className="qt-dim">
          2^−ΔΔCt assumes both assays double every cycle. If a standard curve says otherwise, use Pfaffl: it raises each
          measured efficiency to its own ΔCt instead of assuming 2.
        </p>
      </Panel>

      {r ? (
        <Panel title="Result">
          <Results
            items={[
              { label: 'ΔCt, treated', value: fix(r.dCtSample, 2), hint: 'target − reference' },
              { label: 'ΔCt, control', value: fix(r.dCtControl, 2) },
              { label: 'ΔΔCt', value: fix(r.ddCt, 2) },
              { label: method === 'pfaffl' ? 'Ratio (Pfaffl)' : 'Fold change', value: fix(r.value, 2) + '×' },
              { label: 'log₂ fold change', value: fix(r.log2, 2) },
              { label: 'Range from replicates', value: `${fix(r.range[0], 2)}× to ${fix(r.range[1], 2)}×`, hint: '±1 SD of ΔΔCt' },
            ]}
          />
          <Notice tone={r.direction === 'up' ? 'success' : r.direction === 'down' ? 'warning' : 'info'}>
            {r.direction === 'up'
              ? `The target is about ${fix(r.value, 2)}× higher in the treated sample than in the control.`
              : r.direction === 'down'
                ? `The target is about ${fix(1 / r.value, 2)}× lower in the treated sample than in the control.`
                : 'No difference between the treated sample and the control.'}
          </Notice>
          <Table label="Means">
            <thead><tr><th></th><th>Target gene</th><th>Reference gene</th><th>ΔCt</th></tr></thead>
            <tbody>
              <tr><td>Treated</td><td>{fix(r.means.targetSample, 2)}</td><td>{fix(r.means.refSample, 2)}</td><td>{fix(r.dCtSample, 2)}</td></tr>
              <tr><td>Control</td><td>{fix(r.means.targetControl, 2)}</td><td>{fix(r.means.refControl, 2)}</td><td>{fix(r.dCtControl, 2)}</td></tr>
            </tbody>
          </Table>
          <CodeOut
            title="For your notebook"
            text={[
              `Method            ${method === 'pfaffl' ? 'Pfaffl' : '2^-ddCt (Livak and Schmittgen)'}`,
              `dCt treated       ${r.dCtSample.toFixed(3)}`,
              `dCt control       ${r.dCtControl.toFixed(3)}`,
              `ddCt              ${r.ddCt.toFixed(3)}`,
              `Fold change       ${r.value.toFixed(3)}`,
              `log2 fold change  ${r.log2.toFixed(3)}`,
            ].join('\n')}
            filename="qpcr-result.txt"
          />
        </Panel>
      ) : (
        <Notice tone="info">Enter at least one Ct value in each of the four boxes.</Notice>
      )}

      <Panel title="Efficiency from a standard curve">
        <div className="qt-row is-tight">
          <Num label="Slope of Ct against log₁₀ dilution" value={slope} onChange={setSlope} step="any" />
        </div>
        <Results
          items={[
            { label: 'Efficiency', value: fromCurve === null ? '—' : `${fix(fromCurve, 1)}%`, hint: 'E = 10^(−1/slope) − 1' },
          ]}
        />
        <p className="qt-dim">A slope of −3.32 is 100% efficiency. Between 90 and 110% is usually accepted; outside that, redesign the assay rather than correcting for it.</p>
      </Panel>
    </div>
  )
}
