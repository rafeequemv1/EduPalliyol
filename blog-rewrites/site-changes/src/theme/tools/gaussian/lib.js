// The Gaussian tools' core, with no UI: a Gaussian 09/16 log reader (one pass over the lines), a
// molecule reader that also takes logs, the .gjf writer, Gen/GenECP blocks and route-line helpers.
// Units, XYZ/ORCA writers, electron counting and spectrum curves come from the ORCA tools.
import { ELEMENTS } from '../qe/elements.js'
import { parseMolecule as parseOther, zOf, countsOf } from '../orca/lib.js'
import { findGaussianErrors } from './errors.js'

const SYMBOL = Object.fromEntries(ELEMENTS.map((e) => [e.z, e.symbol]))
export const symbolOfZ = (z) => SYMBOL[z] || null

const FLOAT = /-?\d+\.\d+/g
const nums = (s) => (String(s).match(FLOAT) || []).map(Number)
const dashes = (l) => /^\s*-{10,}\s*$/.test(l)
const dhms = (m) => +m[1] * 86400 + +m[2] * 3600 + +m[3] * 60 + +m[4]

/** Does this text look like a Gaussian output (.log / .out)? */
export function isGaussianLog(t) {
  return /Entering Gaussian System|Gaussian, Inc\.|Normal termination of Gaussian|Error termination via Lnk1e|\bSCF Done:\s+E\(/.test(String(t || ''))
}

/**
 * Everything useful in a Gaussian log. Returns
 * { isGaussian, version, link0, routes, charge, mult, jobs, normal, errorLink, status, scf, post,
 *   geoms, opt, freqs, thermo, orbitals, dipole, excited, nmr, cpu, elapsed, errors, ... }.
 */
export function parseGaussianLog(text) {
  const t = String(text || '').replace(/\r/g, '')
  const L = t.split('\n')
  const r = {
    isGaussian: isGaussianLog(t), version: null, link0: {}, routes: [], charge: null, mult: null,
    jobs: 0, normal: 0, errorLink: null, errorLine: null, scf: [], post: [], geoms: [], convs: [],
    optDone: false, optStopped: false, stationary: false, freqs: [], thermo: null, orbitals: null,
    dipole: null, excited: [], nmr: [], cpu: 0, elapsed: 0,
  }
  let th = null, inEig = false
  for (let i = 0; i < L.length; i++) {
    const l = L[i]
    if (l.startsWith(' Entering Gaussian System')) { r.jobs++; continue }
    if (!r.version) { const v = /^\s*Gaussian (\d\d):\s+(\S+)/.exec(l); if (v) { r.version = `Gaussian ${v[1]} (${v[2].replace(/,$/, '')})`; continue } }
    if (!r.routes.length) { const k = /^\s*%(\w+)=(\S+)/.exec(l); if (k) r.link0[k[1].toLowerCase()] = k[2] }
    // Route: " #…" right after a dashed line, wrapped lines joined, up to the next dashed line.
    if (/^ #/.test(l) && i > 0 && dashes(L[i - 1])) {
      let s = ''
      for (let k = i; k < L.length && !dashes(L[k]); k++) s += L[k].replace(/^ /, '')
      r.routes.push(s.trim())
      continue
    }
    if (r.charge == null) { const c = /^\s*Charge =\s*(-?\d+)\s+Multiplicity =\s*(\d+)/.exec(l); if (c) { r.charge = +c[1]; r.mult = +c[2]; continue } }
    if (l.includes('SCF Done:')) { const m = /SCF Done:\s+E\((\S+)\)\s+=\s+(-?\d+\.\d+)/.exec(l); if (m) r.scf.push({ method: m[1], e: +m[2], at: i }); continue }
    if (l.includes('EUMP2 =')) { const m = /EUMP2 =\s*(-?[\d.]+D[+-]\d+)/.exec(l); if (m) r.post.push({ label: 'MP2', e: +m[1].replace('D', 'e'), at: i }); continue }
    if (/^\s*CCSD\(T\)=\s*/.test(l)) { const m = /CCSD\(T\)=\s*(-?[\d.]+D[+-]\d+)/.exec(l); if (m) r.post.push({ label: 'CCSD(T)', e: +m[1].replace('D', 'e'), at: i }); continue }
    const orient = /^\s*(Standard|Input|Z-Matrix) orientation:/.exec(l)
    if (orient) {
      const atoms = []
      let k = i + 5
      for (; k < L.length && !dashes(L[k]); k++) {
        const m = /^\s*\d+\s+(-?\d+)\s+(?:-?\d+\s+)?(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s*$/.exec(L[k])
        if (!m) break
        const el = symbolOfZ(+m[1])
        if (el) atoms.push({ el, x: +m[2], y: +m[3], z: +m[4] })
      }
      if (atoms.length) r.geoms.push({ kind: orient[1], atoms, at: i })
      i = k
      continue
    }
    if (/^\s+Item\s+Value\s+Threshold\s+Converged\?/.test(l)) {
      const rows = []
      for (let k = i + 1; k <= i + 4 && k < L.length; k++) {
        const m = /^\s*(Maximum\s+Force|RMS\s+Force|Maximum\s+Displacement|RMS\s+Displacement)\s+(\S+)\s+(\S+)\s+(YES|NO)/.exec(L[k])
        if (m) rows.push({ item: m[1].replace(/\s+/g, ' '), value: parseFloat(m[2]), tol: parseFloat(m[3]), ok: m[4] === 'YES' })
      }
      if (rows.length) r.convs.push({ rows, e: r.scf.length ? r.scf[r.scf.length - 1].e : null, at: i })
      continue
    }
    if (l.includes('Optimization completed')) { r.optDone = true; continue }
    if (l.includes('Optimization stopped')) { r.optStopped = true; continue }
    if (l.includes('-- Stationary point found')) { r.stationary = true; continue }
    if (l.includes('Harmonic frequencies (cm**-1)')) { r.freqs = []; continue }
    const fq = /^\s*Frequencies --(?!-)(.*)$/.exec(l)
    if (fq) {
      const f = nums(fq[1])
      const modes = f.map((freq) => ({ freq, red: null, ir: null, raman: null, disp: [] }))
      let k = i + 1
      for (; k < L.length; k++) {
        const s = L[k]
        if (/^\s*Atom\s+AN\s+X/.test(s)) break
        const v = /^\s*(Red\. masses|IR Inten|Raman Activ)\s+--(.*)$/.exec(s)
        if (v) { const key = v[1].startsWith('Red') ? 'red' : v[1].startsWith('IR') ? 'ir' : 'raman'; nums(v[2]).forEach((x, j) => { if (modes[j]) modes[j][key] = x }) }
        if (/^\s*$/.test(s) || /Frequencies --/.test(s)) { k--; break }
      }
      if (k < L.length && /^\s*Atom\s+AN\s+X/.test(L[k])) {
        for (k = k + 1; k < L.length; k++) {
          const m = /^\s*\d+\s+\d+\s+(.*)$/.exec(L[k])
          if (!m) break
          const v = nums(m[1])
          if (v.length < 3 * modes.length) break
          modes.forEach((md, j) => md.disp.push([v[3 * j], v[3 * j + 1], v[3 * j + 2]]))
        }
      }
      r.freqs.push(...modes)
      i = k - 1
      continue
    }
    if (l.includes('Temperature') && l.includes('Kelvin.')) { const m = /Temperature\s+([\d.]+)\s+Kelvin\.\s+Pressure\s+([\d.]+)\s+Atm/.exec(l); if (m) { th = { T: +m[1], P: +m[2] }; r.thermo = th } continue }
    if (th) {
      const g = (re) => { const m = re.exec(l); return m ? +m[1] : null }
      let v
      if ((v = g(/Zero-point correction=\s+(-?[\d.]+)/)) != null) th.zpe = v
      else if ((v = g(/Thermal correction to Energy=\s+(-?[\d.]+)/)) != null) th.uCorr = v
      else if ((v = g(/Thermal correction to Enthalpy=\s+(-?[\d.]+)/)) != null) th.hCorr = v
      else if ((v = g(/Thermal correction to Gibbs Free Energy=\s+(-?[\d.]+)/)) != null) th.gCorr = v
      else if ((v = g(/Sum of electronic and zero-point Energies=\s+(-?[\d.]+)/)) != null) th.EZPE = v
      else if ((v = g(/Sum of electronic and thermal Energies=\s+(-?[\d.]+)/)) != null) th.U = v
      else if ((v = g(/Sum of electronic and thermal Enthalpies=\s+(-?[\d.]+)/)) != null) th.H = v
      else if ((v = g(/Sum of electronic and thermal Free Energies=\s+(-?[\d.]+)/)) != null) th.G = v
      else if (th.S == null && /^\s*Total\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*$/.test(l)) th.S = nums(l)[2]
      if (v != null) continue
    }
    const eig = /^\s*(Alpha|Beta)\s+(occ|virt)\. eigenvalues --(.*)$/.exec(l)
    if (eig) {
      if (!inEig) r.orbitals = { aOcc: [], aVirt: [], bOcc: [], bVirt: [] }
      inEig = true
      r.orbitals[(eig[1] === 'Alpha' ? 'a' : 'b') + (eig[2] === 'occ' ? 'Occ' : 'Virt')].push(...nums(eig[3]))
      continue
    }
    inEig = false
    if (l.includes('Dipole moment (field-independent basis, Debye)')) { const m = /Tot=\s*(-?[\d.]+)/.exec(L[i + 1] || ''); if (m) r.dipole = +m[1]; continue }
    if (l.includes('Excitation energies and oscillator strengths')) { r.excited = []; continue }
    const ex = /^\s*Excited State\s+(\d+):\s+(\S+)\s+(-?[\d.]+) eV\s+(-?[\d.]+) nm\s+f=(-?[\d.]+)/.exec(l)
    if (ex) { r.excited.push({ n: +ex[1], label: `State ${ex[1]} (${ex[2]})`, sym: ex[2], ev: +ex[3], nm: +ex[4], cm: +ex[3] * 8065.543937, f: +ex[5] }); continue }
    if (l.includes('Magnetic shielding tensor (ppm)')) { r.nmr = []; continue }
    const nm = /^\s*(\d+)\s+([A-Z][a-z]?)\s+Isotropic =\s+(-?[\d.]+)\s+Anisotropy =\s+(-?[\d.]+)/.exec(l)
    if (nm) { r.nmr.push({ atom: +nm[1], el: nm[2], iso: +nm[3], aniso: +nm[4] }); continue }
    if (l.includes('Normal termination of Gaussian')) { r.normal++; continue }
    const et = /Error termination via Lnk1e in \S*?[/\\]?l(\d+)\.exe/.exec(l) || /Error termination request processed by link (\d+)/.exec(l)
    if (et) { r.errorLink = +et[1]; r.errorLine = l.trim(); continue }
    let m
    if ((m = /Job cpu time:\s+(\d+) days\s+(\d+) hours\s+(\d+) minutes\s+([\d.]+) seconds/.exec(l))) { r.cpu += dhms(m); continue }
    if ((m = /Elapsed time:\s+(\d+) days\s+(\d+) hours\s+(\d+) minutes\s+([\d.]+) seconds/.exec(l))) { r.elapsed += dhms(m) }
  }
  if (!r.jobs && (r.routes.length || r.scf.length)) r.jobs = Math.max(1, r.routes.length)
  r.errors = findGaussianErrors(t)
  r.status = r.errorLink != null ? 'error' : r.jobs && r.normal >= r.jobs ? 'normal' : 'unfinished'
  r.route = r.routes[0] || ''
  r.energy = r.scf.length ? r.scf[r.scf.length - 1].e : null
  r.method = r.scf.length ? r.scf[r.scf.length - 1].method : null
  const std = r.geoms.filter((g) => g.kind === 'Standard')
  r.frames = std.length ? std : r.geoms.filter((g) => g.kind === 'Input')
  r.lastGeom = r.frames.length ? r.frames[r.frames.length - 1].atoms : r.geoms.length ? r.geoms[r.geoms.length - 1].atoms : null
  // The energy of each frame: the first SCF energy printed after it.
  for (const f of r.frames) { const s = r.scf.find((x) => x.at > f.at); f.e = s ? s.e : null }
  r.imaginary = r.freqs.filter((f) => f.freq < 0)
  r.isTS = /opt\s*[=(]\s*\(?[^)\s]*\bts\b/i.test(r.routes.join(' ')) || /\bqst[23]\b/i.test(r.routes.join(' '))
  r.isOpt = /\bopt\b/i.test(r.routes.join(' ')) || r.convs.length > 0
  r.opt = r.isOpt ? { steps: r.convs.length, converged: r.optDone || r.stationary, failed: r.optStopped, convs: r.convs, last: r.convs[r.convs.length - 1]?.rows || [] } : null
  if (r.thermo) {
    const T = r.thermo
    T.Eel = T.EZPE != null && T.zpe != null ? T.EZPE - T.zpe : T.G != null && T.gCorr != null ? T.G - T.gCorr : null
    if (T.zpe == null || T.G == null) r.thermo = T.G != null ? T : null
  }
  if (r.orbitals) {
    const o = r.orbitals
    const gap = (occ, virt) => (occ.length && virt.length ? { homo: occ[occ.length - 1], lumo: virt[0] } : null)
    const a = gap(o.aOcc, o.aVirt), b = gap(o.bOcc, o.bVirt)
    if (a) {
      const homo = b ? Math.max(a.homo, b.homo) : a.homo, lumo = b ? Math.min(a.lumo, b.lumo) : a.lumo
      r.frontier = { homo: homo * 27.211386245988, lumo: lumo * 27.211386245988, gap: (lumo - homo) * 27.211386245988, open: !!b }
    }
  }
  return r
}

/**
 * A molecule from a Gaussian log (its last geometry), a .gjf/.com, XYZ (or a trajectory), an ORCA
 * input or output. { atoms, charge, mult, format, frames } or throws a readable Error.
 */
export function parseAnyMolecule(text) {
  const t = String(text || '')
  if (isGaussianLog(t)) {
    const r = parseGaussianLog(t)
    if (r.lastGeom) {
      const what = r.opt ? (r.opt.converged ? 'optimised geometry' : 'last geometry, optimisation not finished') : 'last geometry'
      return { atoms: r.lastGeom, charge: r.charge, mult: r.mult, format: `Gaussian log (${what})`, frames: r.frames.length, log: r }
    }
    throw new Error('This Gaussian log has no geometry yet (no "Standard orientation" or "Input orientation" block).')
  }
  if (/^\s*#/m.test(t) && /^\s*-?\d+\s+\d+\s*$/m.test(t) && !/^\s*[A-Z][a-z]?\s+-?\d*\.?\d+\s+-?\d*\.?\d+\s+-?\d*\.?\d+/m.test(t)) {
    throw new Error('This looks like a Z-matrix input. Open it in GaussView or Avogadro and save Cartesian coordinates, then paste them here.')
  }
  return parseOther(t)
}

// ---------------------------------------------------------------- writing inputs

const fx = (v) => v.toFixed(8).padStart(15)

/** Cartesian lines for a .gjf molecule specification. */
export const gjfAtoms = (atoms) => atoms.map((a) => ` ${a.el.padEnd(2)} ${fx(a.x)} ${fx(a.y)} ${fx(a.z)}`).join('\n')

/**
 * A complete Gaussian input. sections: the blocks after the geometry, each followed by one blank
 * line (ModRedundant lines, the Gen basis, the ECPs…). Ends with the blank lines Gaussian needs.
 */
export function writeGjf({ nproc, mem, chk, oldchk, route, title = 'Title', charge = 0, mult = 1, atoms, sections = [] }) {
  const L = []
  if (oldchk) L.push(`%oldchk=${oldchk}`)
  if (chk) L.push(`%chk=${chk}`)
  if (mem) L.push(`%mem=${mem}`)
  if (nproc) L.push(`%nprocshared=${nproc}`)
  L.push(route.trim().startsWith('#') ? route.trim() : '#P ' + route.trim(), '', title.trim() || 'Title', '', `${charge} ${mult}`, gjfAtoms(atoms), '')
  for (const s of sections.filter((x) => x && x.trim())) L.push(s.trimEnd(), '')
  return L.join('\n') + '\n'
}

/** Route keywords split on spaces, keeping "SCRF=(SMD, Solvent=Water)" in one piece. */
export function routeTokens(route) {
  const s = String(route || '').replace(/^\s*#[nNpPtT]?/, '').trim()
  const out = []
  let cur = '', depth = 0
  for (const c of s) {
    if (c === '(') depth++
    if (c === ')') depth = Math.max(0, depth - 1)
    if (/\s/.test(c) && depth === 0) { if (cur) out.push(cur); cur = '' } else cur += c
  }
  if (cur) out.push(cur)
  return out
}

/** The method and basis of a route ("B3LYP/6-31G(d)"), with the job keywords removed. */
export function routeLevel(route, drop = /^(opt|freq|irc|scan|geom|guess|stable|td|nmr|sp|force)(\b|=|\()/i) {
  return routeTokens(route).filter((k) => !drop.test(k))
}

// ---------------------------------------------------------------- basis sets

/** Elements in order of first appearance. */
export const elementsOf = (atoms) => [...new Set(atoms.map((a) => a.el))]

/** Elements beyond Kr (Z > 36) need an effective core potential with most basis sets. */
export const heavy = (el) => zOf(el) > 36
export const isTM3d = (el) => { const z = zOf(el); return z >= 21 && z <= 30 }

/** Which elements a basis set family covers in Gaussian (roughly; null = no limit known). */
export function basisCovers(basis, el) {
  const z = zOf(el), b = basis.toLowerCase()
  if (/^6-31/.test(b) || /^6-311/.test(b) || /^3-21/.test(b) || /^sto-3g/.test(b)) return z <= 36
  if (/cc-p/.test(b)) return z <= 18 || (z >= 31 && z <= 36) || z === 20
  if (/^def2/.test(b) || /lanl2dz|sdd/.test(b)) return z <= 86
  return true
}

/**
 * Gen / GenECP blocks. assign: { El: basis name }, ecp: { El: ECP name } (only for elements that
 * get one). Returns { keyword: 'Gen' | 'GenECP', basis, ecp }.
 */
export function genBlocks(elements, assign, ecp = {}) {
  const group = (map, els) => {
    const g = new Map()
    for (const el of els) { const k = map[el]; if (!k) continue; if (!g.has(k)) g.set(k, []); g.get(k).push(el) }
    return [...g.entries()]
  }
  const basis = group(assign, elements).map(([b, els]) => `${els.join(' ')} 0\n${b}\n****`).join('\n')
  const ecpEls = elements.filter((el) => ecp[el])
  const ecpText = group(ecp, ecpEls).map(([e, els]) => `${els.join(' ')} 0\n${e}`).join('\n')
  return { keyword: ecpEls.length ? 'GenECP' : 'Gen', basis, ecp: ecpText }
}

/** Heavy-element summary of a molecule for notes. */
export function elementNotes(atoms) {
  const els = Object.keys(countsOf(atoms))
  return { heavy: els.filter(heavy), tm3d: els.filter(isTM3d) }
}

// ---------------------------------------------------------------- imaginary modes

/**
 * The geometry moved along a normal mode so that the atom that moves most moves `amp` Å
 * (sign = direction). Gaussian prints normalised Cartesian displacements in the standard orientation.
 */
export function displaceAlong(atoms, disp, amp = 0.15) {
  const len = disp.map((d) => Math.hypot(...d))
  const max = Math.max(...len) || 1
  const k = amp / max
  return atoms.map((a, i) => ({ el: a.el, x: a.x + k * (disp[i]?.[0] || 0), y: a.y + k * (disp[i]?.[1] || 0), z: a.z + k * (disp[i]?.[2] || 0) }))
}

/**
 * A relaxed scan's "Summary of Optimized Potential Surface Scan": the energy at each point and the
 * scanned coordinates Gaussian lists under it (R1, A1, D1…). Returns
 * { points: [{ n, energy, coords: {R1: 1.4, …} }], names, scanned } or null when there is no table.
 * Energies are in Hartree, relative energies in kcal/mol.
 */
export function parseScan(text) {
  const t = String(text || '').replace(/\r/g, '')
  const at = t.lastIndexOf('Summary of Optimized Potential Surface Scan')
  if (at < 0) return null
  const lines = t.slice(at).split('\n').slice(1)
  const energies = []
  const coords = {}
  let seen = 0
  for (const l of lines) {
    if (/^\s*$/.test(l) && seen) { if (energies.length) break; continue }
    const eig = /^\s*Eigenvalues --\s*(.*)$/.exec(l)
    if (eig) { energies.push(...nums(eig[1])); seen = 1; continue }
    const row = /^\s*([A-Za-z]\w*)\s+(-?\d.*)$/.exec(l)
    if (row && seen) {
      const v = nums(row[2])
      if (v.length) { coords[row[1]] = (coords[row[1]] || []).concat(v); continue }
    }
    if (seen && /----|GradGradGrad|Normal termination/.test(l)) break
  }
  if (!energies.length) return null
  const e0 = Math.min(...energies)
  const names = Object.keys(coords)
  const points = energies.map((e, i) => ({
    n: i + 1, energy: e, relative: (e - e0) * 627.5094740631,
    coords: Object.fromEntries(names.map((k) => [k, coords[k][i]])),
  }))
  // The scanned coordinate is the one that actually changes.
  const scanned = names.find((k) => { const v = coords[k].filter((x) => x != null); return v.length > 1 && Math.max(...v) - Math.min(...v) > 1e-4 }) || names[0] || null
  return { points, names, scanned, min: e0, barrier: (Math.max(...energies) - e0) * 627.5094740631 }
}

/**
 * An IRC run's "Summary of reaction path following": each point's energy and path length, forward
 * and reverse. Returns { points: [{ n, steps, energy, path, relative }], ts, forward, reverse }.
 */
export function parseIrc(text) {
  const t = String(text || '').replace(/\r/g, '')
  const at = t.lastIndexOf('Summary of reaction path following')
  if (at < 0) return null
  const points = []
  for (const l of t.slice(at).split('\n').slice(1)) {
    const m = /^\s*(\d+)\s+(\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s*$/.exec(l)
    if (m) { points.push({ n: +m[1], steps: +m[2], energy: +m[3], path: +m[4] }); continue }
    if (points.length && /^\s*-{5,}\s*$/.test(l)) break
    if (points.length && /Normal termination|Total number of points/.test(l)) break
  }
  if (!points.length) return null
  points.sort((a, b) => a.path - b.path)
  const top = points.reduce((a, b) => (b.energy > a.energy ? b : a), points[0])
  const e0 = Math.min(...points.map((p) => p.energy))
  for (const p of points) p.relative = (p.energy - e0) * 627.5094740631
  return {
    points,
    ts: top,
    forward: points.filter((p) => p.path > 0).length,
    reverse: points.filter((p) => p.path < 0).length,
    barrierForward: (top.energy - points[points.length - 1].energy) * 627.5094740631,
    barrierReverse: (top.energy - points[0].energy) * 627.5094740631,
  }
}
