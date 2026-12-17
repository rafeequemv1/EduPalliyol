// Restriction digest: where every enzyme cuts a sequence, the fragments a digest gives, and a
// picture of the gel.
import { useMemo, useState } from 'react'
import { Button, Checkbox, Notice, SegmentedToggle, Select, Table, TextField } from '@/design-system'
import { CodeOut, Panel, Results } from '../qe/parts.jsx'
import { SequenceInput, useSequence, pct } from './parts.jsx'
import { BY_NAME, SUPPLIERS } from './enzymes.js'
import { digest, surveyAll, cleanDna, compatibleWith, LADDERS, migration } from './digest.js'

const VIEWS = [
  { value: 'unique', label: 'Cuts once' },
  { value: 'cutters', label: 'All cutters' },
  { value: 'none', label: 'Does not cut' },
]

const SIZES = [
  { value: '0', label: 'Any length' },
  { value: '6', label: '6 bases or longer' },
  { value: '8', label: '8 bases or longer' },
]

export default function Digest() {
  const state = useSequence('puc19')
  const [circular, setCircular] = useState(true)
  const [view, setView] = useState('unique')
  const [minSite, setMinSite] = useState('6')
  const [supplier, setSupplier] = useState('N')
  const [chosen, setChosen] = useState([])
  const [ladder, setLadder] = useState('1 kb')
  const [find, setFind] = useState('')

  const seq = useMemo(() => cleanDna(state.text), [state.text])
  const survey = useMemo(
    () => (seq.length ? surveyAll(seq, { circular, supplier, minSite: Number(minSite) }) : null),
    [seq, circular, supplier, minSite]
  )
  const cut = useMemo(() => (seq.length && chosen.length ? digest(seq, chosen, { circular }) : null), [seq, chosen, circular])

  const rows = useMemo(() => {
    if (!survey) return []
    const base = view === 'unique' ? survey.unique : view === 'none' ? survey.nonCutters : survey.cutters
    const q = find.trim().toLowerCase()
    return q ? base.filter((r) => r.name.toLowerCase().includes(q) || r.site.toLowerCase().includes(q)) : base
  }, [survey, view, find])

  const toggle = (name) =>
    setChosen((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]))

  return (
    <div className="qt-tool">
      <Panel title="Your sequence">
        <SequenceInput state={state} label="DNA sequence (plain or FASTA)" />
        <div className="qt-row">
          <SegmentedToggle
            label="Shape"
            options={[{ value: 'linear', label: 'Linear' }, { value: 'circular', label: 'Circular (plasmid)' }]}
            value={circular ? 'circular' : 'linear'}
            onChange={(v) => setCircular(v === 'circular')}
          />
          <Select label="Supplier" value={supplier} onValueChange={setSupplier}
            options={[{ value: '', label: 'Every enzyme in REBASE' }, ...Object.entries(SUPPLIERS).map(([k, v]) => ({ value: k, label: v }))]} />
          <Select label="Site length" value={minSite} onValueChange={setMinSite} options={SIZES} />
        </div>
        {seq.length > 0 && seq.length < state.seq.length && (
          <Notice tone="info">Ambiguity codes and anything that is not A, C, G or T were left out: {seq.length} bases are being searched.</Notice>
        )}
      </Panel>

      {survey && (
        <Panel title="Which enzymes cut">
          <Results
            items={[
              { label: 'Sequence', value: `${survey.length} ${circular ? 'bp, circular' : 'bp, linear'}` },
              { label: 'Enzymes searched', value: survey.rows.length },
              { label: 'Cut exactly once', value: survey.unique.length, hint: 'The ones worth cloning into' },
              { label: 'Do not cut at all', value: survey.nonCutters.length },
            ]}
          />
          <div className="qt-row">
            <SegmentedToggle label="Show" options={VIEWS} value={view} onChange={setView} />
            <TextField label="Find an enzyme" type="search" placeholder="EcoRI, GAATTC…" value={find} onChange={(e) => setFind(e.target.value)} />
          </div>
          <Table label="Enzymes">
            <thead>
              <tr><th>Enzyme</th><th>Site</th><th>Ends</th><th>Cuts</th><th>Positions</th><th /></tr>
            </thead>
            <tbody>
              {rows.slice(0, 80).map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  <td className="qt-mono">{r.site}</td>
                  <td>{r.ends}</td>
                  <td>{r.count}</td>
                  <td className="qt-mono">{r.positions.slice(0, 8).map((p) => p + 1).join(', ')}{r.positions.length > 8 ? '…' : ''}</td>
                  <td>
                    {r.count > 0 && (
                      <Button size="sm" variant={chosen.includes(r.name) ? 'primary' : 'secondary'} onClick={() => toggle(r.name)}>
                        {chosen.includes(r.name) ? 'In the digest' : 'Digest with this'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          {rows.length > 80 && <p className="qt-dim">Showing the first 80 of {rows.length}. Use the search box to narrow it down.</p>}
          {!rows.length && <Notice tone="info">Nothing to show here. Try another view, or allow shorter recognition sites.</Notice>}
        </Panel>
      )}

      {cut && cut.cuts.length > 0 && (
        <Panel title={`Digest with ${chosen.join(' + ')}`}>
          <Results
            items={[
              { label: 'Cuts', value: cut.cuts.length },
              { label: 'Fragments', value: cut.fragments.length },
              { label: 'Largest', value: `${cut.bands[0]} bp` },
              { label: 'Smallest', value: `${cut.bands[cut.bands.length - 1]} bp` },
            ]}
          />
          <Table label="Fragments">
            <thead><tr><th>#</th><th>Length</th><th>From</th><th>To</th><th>Starts at</th></tr></thead>
            <tbody>
              {cut.fragments.map((f, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{f.length} bp</td>
                  <td>{f.from || (circular ? '—' : 'the 5′ end')}</td>
                  <td>{f.to || (circular ? '—' : 'the 3′ end')}</td>
                  <td>{f.start + 1}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Table label="Cut positions and the ends they leave">
            <thead><tr><th>Enzyme</th><th>Top strand cut</th><th>Bottom strand cut</th><th>End</th><th>Overhang</th></tr></thead>
            <tbody>
              {cut.cuts.map((c, i) => (
                <tr key={i}>
                  <td>{c.enzyme}</td>
                  <td>{c.top + 1}</td>
                  <td>{c.bottom + 1}</td>
                  <td>{c.ends.kind}</td>
                  <td className="qt-mono">{c.ends.seq || '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Gel bands={cut.bands} ladder={LADDERS[ladder]} />
          <Select label="Ladder" value={ladder} onValueChange={setLadder}
            options={Object.keys(LADDERS).map((k) => ({ value: k, label: k + ' ladder' }))} />

          {chosen.length === 1 && compatibleWith(chosen[0]).length > 0 && (
            <Notice tone="info">
              {chosen[0]} leaves ends that can be ligated to: {compatibleWith(chosen[0]).slice(0, 12).join(', ')}
              {compatibleWith(chosen[0]).length > 12 ? ' and others' : ''}.
            </Notice>
          )}

          <CodeOut
            title="Fragments as a table"
            text={['# Digest of ' + (state.name || 'sequence') + ' with ' + chosen.join(' + '),
              '# ' + cut.length + ' bp, ' + (circular ? 'circular' : 'linear'),
              'fragment\tlength_bp\tfrom\tto\tstart',
              ...cut.fragments.map((f, i) => `${i + 1}\t${f.length}\t${f.from || '-'}\t${f.to || '-'}\t${f.start + 1}`)].join('\n')}
            filename="digest.tsv"
          />
          <Button variant="secondary" onClick={() => setChosen([])}>Clear the digest</Button>
        </Panel>
      )}

      {cut && !cut.cuts.length && chosen.length > 0 && (
        <Notice tone="warning">{chosen.join(' + ')} does not cut this sequence.</Notice>
      )}
    </div>
  )
}

/** A gel lane picture: the ladder on the left, the digest beside it. */
function Gel({ bands, ladder }) {
  const top = Math.max(ladder[0], bands[0] || 0)
  const bottom = Math.min(ladder[ladder.length - 1], ...bands.filter(Boolean), 100)
  const H = 300, W = 320
  const y = (bp) => 26 + migration(bp, { top, bottom }) * (H - 50)
  return (
    <figure className="qt-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gel" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width={W} height={H} className="qt-c-bg" />
        <text x="70" y="16" textAnchor="middle" className="qt-c-tick">Ladder</text>
        <text x="210" y="16" textAnchor="middle" className="qt-c-tick">Digest</text>
        {ladder.map((bp) => (
          <g key={bp}>
            <rect x="26" y={y(bp)} width="88" height="3" className="qt-c-line qt-c0" fill="currentColor" opacity="0.45" />
            <text x="120" y={y(bp) + 4} className="qt-c-tick" fontSize="10">{bp >= 1000 ? `${bp / 1000} kb` : bp}</text>
          </g>
        ))}
        {bands.map((bp, i) => (
          <g key={i}>
            <rect x="166" y={y(bp)} width="88" height="4" className="qt-c-line qt-c1" fill="currentColor" opacity="0.85" />
            <text x="260" y={y(bp) + 4} className="qt-c-tick" fontSize="10">{bp} bp</text>
          </g>
        ))}
      </svg>
      <figcaption className="qt-chart-bar"><span className="qt-dim">Migration is drawn against the log of the fragment length, the way a gel runs. Fragments within a few per cent of each other will run as one band.</span></figcaption>
    </figure>
  )
}
