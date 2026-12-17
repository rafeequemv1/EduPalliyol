import { useMemo, useState } from 'react'
import { Checkbox, Notice, SegmentedToggle, TextField } from '@/design-system'
import { Panel, Num, CodeOut } from '../qe/parts.jsx'

export default function JobScriptGenerator() {
  const [sched, setSched] = useState('slurm')
  const [name, setName] = useState('g16-job')
  const [input, setInput] = useState('job.gjf')
  const [exe, setExe] = useState('g16')
  const [load, setLoad] = useState('module load gaussian/16')
  const [n, setN] = useState('16')
  const [memGB, setMemGB] = useState('32')
  const [hours, setHours] = useState('24')
  const [part, setPart] = useState('')
  const [account, setAccount] = useState('')
  const [scratch, setScratch] = useState(true)
  const [fchk, setFchk] = useState(true)
  const r = useMemo(() => {
    const N = Math.max(1, parseInt(n) || 1), G = Math.max(1, parseFloat(memGB) || 8)
    const gmem = Math.max(1, Math.floor(G * 0.85))
    const base = input.replace(/\.(gjf|com|inp)$/i, '')
    const H = parseFloat(hours) || 1
    const wall = `${String(Math.floor(H)).padStart(2, '0')}:${String(Math.round((H % 1) * 60)).padStart(2, '0')}:00`
    const L = ['#!/bin/bash']
    if (sched === 'slurm') {
      L.push(`#SBATCH --job-name=${name}`, '#SBATCH --nodes=1', '#SBATCH --ntasks=1', `#SBATCH --cpus-per-task=${N}`, `#SBATCH --mem=${Math.ceil(G)}G`, `#SBATCH --time=${wall}`)
      if (part.trim()) L.push(`#SBATCH --partition=${part.trim()}`)
      if (account.trim()) L.push(`#SBATCH --account=${account.trim()}`)
      L.push('#SBATCH --output=%x-%j.out', '', 'SUBMIT_DIR="$SLURM_SUBMIT_DIR"', 'JOB_ID="$SLURM_JOB_ID"')
    } else {
      L.push(`#PBS -N ${name}`, `#PBS -l select=1:ncpus=${N}:mem=${Math.ceil(G)}gb`, `#PBS -l walltime=${wall}`)
      if (part.trim()) L.push(`#PBS -q ${part.trim()}`)
      if (account.trim()) L.push(`#PBS -A ${account.trim()}`)
      L.push('#PBS -j oe', '', 'SUBMIT_DIR="$PBS_O_WORKDIR"', 'JOB_ID="$PBS_JOBID"')
    }
    L.push('', '# Load Gaussian (ask your cluster support for the exact module name)', load.trim() || '# module load gaussian/16')
    if (scratch) L.push('', '# Gaussian writes large temporary files (.rwf, .int): put them on a fast scratch disk', 'export GAUSS_SCRDIR="${TMPDIR:-/tmp}/$USER-g16-$JOB_ID"', 'mkdir -p "$GAUSS_SCRDIR"')
    L.push('', 'cd "$SUBMIT_DIR"', `${exe} < ${input} > ${base}.log`)
    if (fchk) L.push('', '# A formatted checkpoint for GaussView, Avogadro, Multiwfn', `[ -f ${base}.chk ] && formchk ${base}.chk ${base}.fchk`)
    if (scratch) L.push('', '# Clean up the scratch files', 'rm -rf "$GAUSS_SCRDIR"')
    return { text: L.join('\n') + '\n', N, gmem, base, file: `${name}.${sched === 'slurm' ? 'slurm' : 'pbs'}` }
  }, [sched, name, input, exe, load, n, memGB, hours, part, account, scratch, fchk])
  return (
    <>
      <Panel title="Job">
        <div className="qt-row">
          <div><SegmentedToggle label="Scheduler" options={[{ value: 'slurm', label: 'SLURM' }, { value: 'pbs', label: 'PBS Pro' }]} value={sched} onChange={setSched} /></div>
          <TextField label="Job name" value={name} onChange={(e) => setName(e.target.value.replace(/\s+/g, '-'))} />
          <TextField label="Input file" value={input} onChange={(e) => setInput(e.target.value.trim())} />
        </div>
        <div className="qt-row">
          <div><SegmentedToggle label="Gaussian" options={[{ value: 'g16', label: 'g16' }, { value: 'g09', label: 'g09' }]} value={exe} onChange={(v) => { setExe(v); setLoad(`module load gaussian/${v === 'g16' ? '16' : '09'}`) }} /></div>
          <TextField label="How to load Gaussian" value={load} onChange={(e) => setLoad(e.target.value)} spellCheck={false} inputClassName="qt-mono" hint="A module, or: source $g16root/g16/bsd/g16.profile" />
        </div>
      </Panel>
      <Panel title="Resources">
        <div className="qt-row is-tight">
          <Num label="Cores" value={n} onChange={setN} min="1" step="1" />
          <Num label="Memory for the job (GB)" value={memGB} onChange={setMemGB} min="1" step="1" />
          <Num label="Wall time (hours)" value={hours} onChange={setHours} min="0.1" />
          <TextField label="Partition / queue" optional value={part} onChange={(e) => setPart(e.target.value)} />
          <TextField label="Account" optional value={account} onChange={(e) => setAccount(e.target.value)} />
        </div>
        <Checkbox label="Use a scratch folder for Gaussian's temporary files" description="Sets GAUSS_SCRDIR to $TMPDIR (or /tmp) and removes it at the end." checked={scratch} onChange={(e) => setScratch(e.target.checked)} />
        <Checkbox label="Make a formatted checkpoint (formchk) at the end" checked={fchk} onChange={(e) => setFchk(e.target.checked)} />
      </Panel>
      <CodeOut title="Put these lines at the top of your .gjf" text={`%nprocshared=${r.N}\n%mem=${r.gmem}GB\n%chk=${r.base}.chk\n`} note={`%nprocshared must equal the cores you ask for. %mem (${r.gmem} GB) is 85% of the job's memory: Gaussian needs some on top of %mem, and the margin stops the scheduler killing the job.`} />
      <CodeOut title="Job script" text={r.text} filename={r.file} note={sched === 'slurm' ? `Submit with: sbatch ${r.file}` : `Submit with: qsub ${r.file}`} />
      <Notice tone="info">Gaussian runs on one node with shared memory (%nprocshared): ask for one task with several CPUs, not several MPI tasks. Running across nodes needs Linda (%LindaWorkers), which most licences do not include.</Notice>
    </>
  )
}
