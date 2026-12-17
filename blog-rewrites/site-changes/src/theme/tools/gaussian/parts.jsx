// Shared pieces of the Gaussian tools: a molecule input that also reads Gaussian logs, and a log
// input (upload or paste, with an example). Charge/multiplicity and the generic pieces come from
// the ORCA and Quantum ESPRESSO tools.
import { useMemo, useState } from 'react'
import { Button, FileInput, TextField } from '@/design-system'
import { readFile } from '../qe/parts.jsx'
import { MOLECULES } from '../orca/parts.jsx'
import { parseAnyMolecule } from './lib.js'

export const GAUSSIAN_BASE = '/tools/gaussian'
export const MOLECULE_LABEL = 'Molecule (XYZ, Gaussian .gjf/.com or .log, or ORCA input/output)'

/** Paste or upload a molecule, Gaussian logs included; initial: an example's key or a text. */
export function useGMolecule(initial = 'water') {
  const [text, setText] = useState(MOLECULES[initial]?.text ?? initial)
  const parsed = useMemo(() => {
    try { return { mol: parseAnyMolecule(text), error: '' } } catch (e) { return { mol: null, error: e.message } }
  }, [text])
  return { text, setText, ...parsed }
}

/** Upload or paste a Gaussian log; returns [text, ui, setText]. */
export function useLogInput({ label = 'Your Gaussian log', samples = [] } = {}) {
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  async function onFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    if (f.size > 150e6) { setErr('That file is over 150 MB. Paste the end of the log instead.'); return }
    setErr(''); setText(await readFile(f))
  }
  const ui = (
    <>
      <div className="qt-row">
        <FileInput label="Upload the log file" buttonLabel="Upload .log" accept=".log,.out,.txt" onChange={onFile} error={err} />
        {samples.length > 0 && <div className="qt-actions">{samples.map((s) => <Button key={s.label} variant="secondary" size="sm" onClick={() => setText(s.text)}>{s.label}</Button>)}</div>}
      </div>
      <TextField label={`Or paste it here (${label})`} multiline rows={7} spellCheck={false} inputClassName="qt-mono" value={text} onChange={(e) => setText(e.target.value)} />
      <p className="qt-hint">Your file is read in your browser and never uploaded.</p>
    </>
  )
  return [text, ui, setText]
}

export const time = (s) => (!s ? '–' : s < 60 ? `${s.toFixed(1)} s` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : s < 86400 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : `${Math.floor(s / 86400)} d ${Math.round((s % 86400) / 3600)} h`)
