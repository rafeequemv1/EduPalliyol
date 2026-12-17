import { useMemo, useState } from 'react'
import { Button, FileInput, Notice, TextField } from '@/design-system'
import { readFile } from '../qe/parts.jsx'
import { parseMolecule } from '../orca/lib.js'

export const SAMPLES = {
  water: { name: 'Water', text: '3\nwater\nO   0.000000   0.000000   0.117300\nH   0.000000   0.757200  -0.469200\nH   0.000000  -0.757200  -0.469200\n' },
  methane: { name: 'Methane', text: '5\nmethane\nC   0.000000   0.000000   0.000000\nH   0.629118   0.629118   0.629118\nH  -0.629118  -0.629118   0.629118\nH  -0.629118   0.629118  -0.629118\nH   0.629118  -0.629118  -0.629118\n' },
  ethanol: { name: 'Ethanol', text: '9\nethanol\nC  -1.161000   0.288000   0.000000\nC   0.139000  -0.494000   0.000000\nO   1.254000   0.378000   0.000000\nH  -1.223000   0.926000   0.885000\nH  -1.223000   0.926000  -0.885000\nH  -2.019000  -0.391000   0.000000\nH   0.194000  -1.143000   0.883000\nH   0.194000  -1.143000  -0.883000\nH   2.062000  -0.151000   0.000000\n' },
  benzene: { name: 'Benzene', text: '12\nbenzene\nC   1.396000   0.000000   0.000000\nC   0.698000   1.209000   0.000000\nC  -0.698000   1.209000   0.000000\nC  -1.396000   0.000000   0.000000\nC  -0.698000  -1.209000   0.000000\nC   0.698000  -1.209000   0.000000\nH   2.479000   0.000000   0.000000\nH   1.240000   2.147000   0.000000\nH  -1.240000   2.147000   0.000000\nH  -2.479000   0.000000   0.000000\nH  -1.240000  -2.147000   0.000000\nH   1.240000  -2.147000   0.000000\n' },
}

/** A molecule typed, uploaded or picked from the examples. Reads XYZ, Gaussian, ORCA and ORCA output. */
export function useMol(initial = '') {
  const [text, setText] = useState(SAMPLES[initial]?.text || '')
  const parsed = useMemo(() => {
    if (!text.trim()) return { mol: null, error: '' }
    try { return { mol: parseMolecule(text), error: '' } } catch (e) { return { mol: null, error: e.message } }
  }, [text])
  return { text, setText, ...parsed }
}

export function MolInput({ state, label = 'Structure (XYZ, Gaussian input, ORCA input or ORCA output)', rows = 8, samples = true }) {
  const { text, setText, mol, error } = state
  const [fileError, setFileError] = useState('')
  async function onFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    if (f.size > 20e6) { setFileError('That file is over 20 MB. Paste the coordinates instead.'); return }
    setFileError(''); setText(await readFile(f))
  }
  return (
    <div className="qt-struct">
      <div className="qt-row">
        <FileInput label="Upload a file" buttonLabel="Upload" accept=".xyz,.gjf,.com,.inp,.out,.log,.txt" onChange={onFile} error={fileError} />
        {samples && (
          <div className="qt-actions">
            {Object.entries(SAMPLES).map(([k, s]) => <Button key={k} variant="secondary" size="sm" onClick={() => setText(s.text)}>{s.name}</Button>)}
          </div>
        )}
      </div>
      <TextField label={label} multiline rows={rows} spellCheck={false} inputClassName="qt-mono" value={text} onChange={(e) => setText(e.target.value)}
        error={error && text.trim() ? error : undefined} />
      {mol && <p className="qt-hint">{mol.atoms.length} atoms · read as {mol.format}{mol.charge != null ? ` · charge ${mol.charge}, multiplicity ${mol.mult}` : ''}</p>}
    </div>
  )
}

export function Empty({ children }) { return <Notice tone="info">{children}</Notice> }
