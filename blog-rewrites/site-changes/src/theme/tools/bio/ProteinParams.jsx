// Molecular weight, pI, extinction coefficient, GRAVY and composition of a protein sequence.
import { useMemo } from 'react'
import { Notice, Table } from '@/design-system'
import { Chart, Panel, Results, CodeOut } from '../qe/parts.jsx'
import { SequenceInput, useSequence, fix } from './parts.jsx'
import { netCharge, proteinParams } from './seq.js'

export default function ProteinParams() {
  const state = useSequence('ubiquitin')
  const { seq, name, kind } = state
  const p = useMemo(() => (seq ? proteinParams(seq) : null), [seq])
  const curve = useMemo(() => {
    if (!seq) return []
    const pts = []
    for (let pH = 0; pH <= 14.001; pH += 0.1) pts.push([pH, netCharge(seq, pH)])
    return pts
  }, [seq])

  return (
    <div className="qt-tool">
      <Panel title="Your protein">
        <SequenceInput state={state} label="Protein sequence (one letter code, plain or FASTA)" />
        {seq && kind !== 'protein' && (
          <Notice tone="warning">That looks like DNA. Translate it first — these numbers are for the amino acid sequence.</Notice>
        )}
        {p && p.unknown > 0 && (
          <Notice tone="warning">{p.unknown} letter{p.unknown > 1 ? 's are' : ' is'} not a standard amino acid, so {p.unknown > 1 ? 'they add' : 'it adds'} nothing to the weight.</Notice>
        )}
      </Panel>

      {p && (
        <>
          <Panel title="Properties">
            <Results
              items={[
                { label: 'Length', value: `${p.length} amino acids` },
                { label: 'Molecular weight', value: `${p.mass.toFixed(2)} Da`, hint: `${(p.mass / 1000).toFixed(3)} kDa` },
                { label: 'Theoretical pI', value: fix(p.pI, 2), hint: 'Bjellqvist pK values' },
                { label: 'Charge at pH 7', value: fix(p.chargeAt7, 2) },
                { label: 'ε280, all Cys reduced', value: `${p.extReduced} M⁻¹cm⁻¹`, hint: `A280 of a 1 g/L solution: ${fix(p.a280Reduced, 3)}` },
                { label: 'ε280, all Cys in cystines', value: `${p.extCystine} M⁻¹cm⁻¹`, hint: p.cystines ? `${p.cystines} cystine${p.cystines > 1 ? 's' : ''}` : 'no cysteines' },
                { label: 'GRAVY', value: fix(p.gravy, 3), hint: 'Kyte and Doolittle; negative is hydrophilic' },
                { label: 'Aliphatic index', value: fix(p.aliphatic, 2), hint: 'Higher means more thermostable' },
                { label: 'Negatively charged (Asp + Glu)', value: p.negative },
                { label: 'Positively charged (Arg + Lys)', value: p.positive },
              ]}
            />
            {!p.extReduced && (
              <Notice tone="info">No tryptophan or tyrosine, so this protein has no absorbance at 280 nm. Measure its concentration another way — a Bradford or BCA assay, or A205.</Notice>
            )}
          </Panel>

          <Panel title="Net charge against pH">
            <Chart
              series={[{ name: 'Net charge', points: curve }]}
              xLabel="pH"
              yLabel="Net charge"
              hlines={[{ at: 0, label: 'neutral' }]}
              vlines={[{ at: p.pI, label: `pI ${p.pI.toFixed(2)}` }]}
              filename="net-charge"
              height={320}
            />
            <p className="qt-dim">At a pH below the pI the protein carries a positive charge, above it a negative one. At the pI it is least soluble, which is what makes isoelectric precipitation work.</p>
          </Panel>

          <Panel title="Amino acid composition">
            <Table label="Amino acid composition">
              <thead><tr><th>Amino acid</th><th>Count</th><th>Per cent</th></tr></thead>
              <tbody>
                {p.composition.map((c) => (
                  <tr key={c.aa}><td>{c.name} ({c.aa})</td><td>{c.n}</td><td>{c.pct.toFixed(1)}%</td></tr>
                ))}
              </tbody>
            </Table>
            <CodeOut
              title="Summary"
              text={[
                `${name || 'protein'}`,
                `Length            ${p.length} aa`,
                `Molecular weight  ${p.mass.toFixed(2)} Da`,
                `Theoretical pI    ${p.pI.toFixed(2)}`,
                `Extinction (red)  ${p.extReduced} M-1 cm-1`,
                `Extinction (ox)   ${p.extCystine} M-1 cm-1`,
                `GRAVY             ${p.gravy.toFixed(3)}`,
                `Aliphatic index   ${p.aliphatic.toFixed(2)}`,
              ].join('\n')}
              filename="protein-properties.txt"
            />
          </Panel>
        </>
      )}
    </div>
  )
}
