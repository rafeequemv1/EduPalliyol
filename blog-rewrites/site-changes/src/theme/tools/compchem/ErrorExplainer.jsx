import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, SegmentedToggle, TextField } from '@/design-system'
import { Panel, readFile } from '../qe/parts.jsx'
import { GAUSSIAN_ERRORS, LINKS } from '../gaussian/errors.js'
import { ORCA_ERRORS } from '../orca/lib.js'
import { QE_ERRORS } from '../qe/ErrorExplainer.jsx'

/** One shape for all three programs. */
const ALL = [
  ...GAUSSIAN_ERRORS.map((e) => ({ program: 'Gaussian', id: `g-${e.id}`, re: e.re, level: e.level, title: e.title, why: e.why, fix: e.fix, where: e.link ? `link l${e.link}` : '' })),
  ...ORCA_ERRORS.map((e) => ({ program: 'ORCA', id: `o-${e.id}`, re: e.re, level: e.level, title: e.title, why: e.why, fix: e.fix, where: '' })),
  ...QE_ERRORS.map((e, i) => ({ program: 'Quantum ESPRESSO', id: `q-${i}`, re: e.match, level: e.level, title: e.title, why: e.what, fix: e.fixes, where: e.where || '' })),
]

const FILTERS = [
  { value: 'all', label: 'All three' },
  { value: 'Gaussian', label: 'Gaussian' },
  { value: 'ORCA', label: 'ORCA' },
  { value: 'Quantum ESPRESSO', label: 'Quantum ESPRESSO' },
]

function detect(text) {
  if (/Gaussian\s*\d\d|Lnk1e|Entering Link 1|Gaussian, Inc/i.test(text)) return 'Gaussian'
  if (/O\s+R\s+C\s+A|ORCA TERMINATED|FINAL SINGLE POINT ENERGY/.test(text)) return 'ORCA'
  if (/Program PWSCF|Quantum ESPRESSO|%%%%%%%%%%|Error in routine/i.test(text)) return 'Quantum ESPRESSO'
  return null
}

const TONE = { error: 'danger', warning: 'warning', info: 'info' }

export default function ErrorExplainer() {
  const [out, setOut] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [fileError, setFileError] = useState('')

  const program = useMemo(() => (out.trim() ? detect(out) : null), [out])
  const hits = useMemo(() => (out.trim() ? ALL.filter((e) => (!program || e.program === program) && e.re.test(out)) : []), [out, program])

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase()
    let list = hits.length ? hits : ALL
    if (filter !== 'all') list = list.filter((e) => e.program === filter)
    if (term) list = ALL.filter((e) => (filter === 'all' || e.program === filter) && `${e.program} ${e.title} ${e.why} ${e.fix.join(' ')} ${e.where}`.toLowerCase().includes(term))
    return list
  }, [hits, q, filter])

  const linkHit = useMemo(() => {
    const m = /l(\d+)\.exe|link\s+(\d+)/i.exec(out)
    const n = m ? parseInt(m[1] || m[2], 10) : null
    return n != null && LINKS[n] ? { n, ...LINKS[n] } : null
  }, [out])

  async function onFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    if (f.size > 80e6) { setFileError('That file is over 80 MB. Paste the last hundred lines instead.'); return }
    setFileError(''); setOut(await readFile(f))
  }

  return (
    <>
      <Panel title="Your output file">
        <div className="qt-row">
          <FileInput label="Upload the output" buttonLabel="Upload file" accept=".log,.out,.txt" onChange={onFile} error={fileError} />
          <div className="qt-actions"><Button variant="secondary" size="sm" onClick={() => { setOut(''); setQ('') }}>Clear</Button></div>
        </div>
        <TextField label="Or paste the last part of it" multiline rows={8} spellCheck={false} inputClassName="qt-mono" value={out} onChange={(e) => setOut(e.target.value)}
          placeholder="Paste the end of a Gaussian .log, an ORCA .out or a pw.x output — the last hundred lines are usually enough." />
        <p className="qt-hint">Nothing is uploaded anywhere: the file is read in your browser and the matching is done there.</p>
      </Panel>

      {out.trim() && (
        <Notice tone={program ? 'info' : 'warning'}>
          {program ? `This looks like ${program} output.` : 'This does not look like Gaussian, ORCA or Quantum ESPRESSO output, so every known message is being searched.'}
          {hits.length ? ` ${hits.length} known ${hits.length === 1 ? 'message was' : 'messages were'} found.` : ' No known message matched — browse or search the list below.'}
        </Notice>
      )}

      {linkHit && (
        <Notice tone="info" title={`The job stopped in link ${linkHit.n}`}>
          Link {linkHit.n} {linkHit.does} When a job dies here it is usually: {linkHit.usual}
        </Notice>
      )}

      <Panel title={hits.length ? 'What the output says' : 'Browse every message'}>
        <div className="qt-row">
          <TextField label="Search" placeholder="convergence, memory, basis, cholesky…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <SegmentedToggle label="Program" options={FILTERS} value={filter} onChange={setFilter} />
        <p className="qt-hint">{shown.length} of {ALL.length} messages{hits.length && !q.trim() ? ' — the ones found in your file' : ''}.</p>
      </Panel>

      {shown.length === 0 && <Notice tone="info">Nothing matches. Try a single word from the message, or clear the search to read the whole list.</Notice>}

      {shown.map((e) => (
        <Notice key={e.id} tone={TONE[e.level] || 'info'} title={e.title}>
          <p className="qt-dim">{e.program}{e.where ? ` · ${e.where}` : ''}</p>
          <p>{e.why}</p>
          <ul className="qt-steps">{e.fix.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </Notice>
      ))}

      <Notice tone="info" title="If your message is not here">
        Search the exact line in the program&rsquo;s own forum — the Gaussian and ORCA user forums and the Quantum ESPRESSO mailing list archive answer most things.
        Before you ask anywhere, check the three that cause most failures: the charge and multiplicity, the units of the coordinates, and whether two atoms have ended up on top of each other.
      </Notice>
    </>
  )
}
