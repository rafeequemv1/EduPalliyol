import { useMemo, useState } from 'react'
import { Button, SearchField, TextField } from '@/design-system'
import { Panel } from '../qe/parts.jsx'
import { GAUSSIAN_ERRORS, LINKS, findGaussianErrors, errorLinkOf } from './errors.js'
import { GAUSSIAN_BASE } from './parts.jsx'
import { SAMPLE_ERROR_502, SAMPLE_ERROR_9999 } from './samples.js'

const LINK_LIST = Object.entries(LINKS).map(([n, l]) => ({ n: +n, ...l }))
const HELP = { 'opt-steps': ['imaginary-frequency-fixer', 'structure-converter'], scf: ['input-generator'], mult: ['input-generator'], 'basis-range': ['genecp-basis-set-builder'], 'gen-format': ['genecp-basis-set-builder'], galloc: ['job-script-generator'], disk: ['job-script-generator'], killed: ['job-script-generator', 'structure-converter'], imaginary: ['imaginary-frequency-fixer'], syntax: ['input-generator'] }
const TOOL = { 'imaginary-frequency-fixer': 'Imaginary frequency fixer', 'structure-converter': 'Get the last geometry', 'input-generator': 'Input generator', 'genecp-basis-set-builder': 'GenECP builder', 'job-script-generator': 'Job script generator' }

export default function ErrorExplainer() {
  const [q, setQ] = useState('')
  const [out, setOut] = useState('')
  const [link, setLink] = useState(null)
  const hits = useMemo(() => (out.trim() ? findGaussianErrors(out) : []), [out])
  const found = out.trim() ? errorLinkOf(out) : null
  const L = link ?? found
  const hitIds = new Set(hits.map((h) => h.id))
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    let list = hits.length ? hits : GAUSSIAN_ERRORS
    if (LINKS[L] && !hits.length) list = list.filter((e) => e.link === L)
    return t ? GAUSSIAN_ERRORS.filter((e) => (e.title + ' ' + e.why + ' ' + e.fix.join(' ') + ' l' + e.link).toLowerCase().includes(t)) : list
  }, [q, hits, L])
  return (
    <>
      <Panel title="Paste the end of your log, or the error line">
        <TextField label="Gaussian log or error message" multiline rows={6} spellCheck={false} inputClassName="qt-mono" value={out} onChange={(e) => { setOut(e.target.value); setLink(null) }} placeholder="Error termination via Lnk1e in /opt/g16/l502.exe" hint="The last 30–50 lines of the .log are usually enough. Nothing is uploaded." />
        <div className="qt-actions">
          <Button size="sm" variant="secondary" onClick={() => { setOut(SAMPLE_ERROR_502); setLink(null) }}>Example: l502</Button>
          <Button size="sm" variant="secondary" onClick={() => { setOut(SAMPLE_ERROR_9999); setLink(null) }}>Example: l9999</Button>
        </div>
        <SearchField label="Search errors" placeholder="Search: SCF, memory, multiplicity, basis, linear angle…" value={q} onChange={(e) => setQ(e.target.value)} />
        {out.trim() && <p className="qt-hint">{hits.filter((h) => h.level === 'error').length ? `Found: ${hits.filter((h) => h.level === 'error').map((h) => h.title).join('; ')}.` : found != null ? `Error termination in l${found}: below is what that link does and its usual causes.` : /Normal termination of Gaussian/.test(out) ? 'This job ended with Normal termination.' : 'No known message found. Pick the link from the list, or search by keyword.'}</p>}
      </Panel>
      <Panel title="Errors by link">
        <div className="qt-actions">
          {LINK_LIST.map((x) => <Button key={x.n} size="sm" variant={L === x.n ? 'accent' : 'secondary'} onClick={() => setLink(L === x.n ? -1 : x.n)}>{x.name}</Button>)}
        </div>
        {L != null && LINKS[L] && (
          <div className="qt-err is-hit">
            <h3>Link {LINKS[L].name}</h3>
            <p><b>What it does:</b> {LINKS[L].name} {LINKS[L].does}</p>
            <p><b>Usual causes of an error here:</b> {LINKS[L].usual}</p>
          </div>
        )}
      </Panel>
      <div className="qt-errors">
        {shown.map((e) => (
          <article key={e.id} className={'qt-err' + (hitIds.has(e.id) ? ' is-hit' : '')}>
            <h3>{e.title}</h3>
            <p><span className={'qt-tag ' + (e.level === 'error' ? 'is-err' : 'is-warn')}>{e.level === 'error' ? 'Error' : 'Warning'}</span>{e.link != null && <span className="qt-tag"> l{e.link}</span>}</p>
            {e.line && <p><code className="qt-inline-code">{e.line}</code></p>}
            <p>{e.why}</p>
            <ul>{e.fix.map((f) => <li key={f}>{f}</li>)}</ul>
            {HELP[e.id] && <div className="qt-actions">{HELP[e.id].map((s) => <Button key={s} size="sm" variant="secondary" href={`${GAUSSIAN_BASE}/${s}`}>{TOOL[s]}</Button>)}</div>}
          </article>
        ))}
        {!shown.length && <p className="qt-hint">{q ? `Nothing matches “${q}”.` : `No specific message is listed for l${L}: see what the link does above, and read the lines just before the error in your log.`}</p>}
      </div>
    </>
  )
}
