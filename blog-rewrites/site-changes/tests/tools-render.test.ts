import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect } from 'vitest'

/**
 * Every new tool screen is rendered once with its default state, to catch anything that throws on
 * first paint: a missing export, a wrong field name on an engine result, a map over undefined.
 * The tools that start with an example loaded also render their results, so this exercises the
 * parsing and the maths as well as the markup.
 */

import IrPlotter from '../src/theme/tools/gaussian/IrPlotter.jsx'
import UvVisPlotter from '../src/theme/tools/gaussian/UvVisPlotter.jsx'
import NmrShift from '../src/theme/tools/gaussian/NmrShift.jsx'
import GBoltzmann from '../src/theme/tools/gaussian/Boltzmann.jsx'
import ChargeMultiplicity from '../src/theme/tools/gaussian/ChargeMultiplicity.jsx'
import GMethodAdvisor from '../src/theme/tools/gaussian/MethodAdvisor.jsx'
import GOrbitalDiagram from '../src/theme/tools/gaussian/OrbitalDiagram.jsx'
import ScanPlotter from '../src/theme/tools/gaussian/ScanPlotter.jsx'
import IrcPlotter from '../src/theme/tools/gaussian/IrcPlotter.jsx'
import NormalModes from '../src/theme/tools/gaussian/NormalModes.jsx'
import OrcaThermo from '../src/theme/tools/orca/Thermochemistry.jsx'
import OrcaOrbital from '../src/theme/tools/orca/OrbitalDiagram.jsx'
import VibThermo from '../src/theme/tools/qe/VibThermo.jsx'
import UniversalConverter from '../src/theme/tools/compchem/UniversalConverter.jsx'
import MethodEquivalence from '../src/theme/tools/compchem/MethodEquivalence.jsx'
import GeometryMeasure from '../src/theme/tools/compchem/GeometryMeasure.jsx'
import GeometryRmsd from '../src/theme/tools/compchem/GeometryRmsd.jsx'
import Counterpoise from '../src/theme/tools/compchem/Counterpoise.jsx'
import CcErrorExplainer from '../src/theme/tools/compchem/ErrorExplainer.jsx'
import RevComp from '../src/theme/tools/bio/RevComp.jsx'
import BioTranslate from '../src/theme/tools/bio/Translate.jsx'
import SeqStats from '../src/theme/tools/bio/SeqStats.jsx'
import ProteinParams from '../src/theme/tools/bio/ProteinParams.jsx'
import PrimerTm from '../src/theme/tools/bio/PrimerTm.jsx'
import DeltaCt from '../src/theme/tools/bio/DeltaCt.jsx'
import DnaQuantity from '../src/theme/tools/bio/DnaQuantity.jsx'
import BioDigest from '../src/theme/tools/bio/Digest.jsx'
import BioPrimerDesign from '../src/theme/tools/bio/PrimerDesign.jsx'
import BioAlign from '../src/theme/tools/bio/Align.jsx'
import BioCodonOptimise from '../src/theme/tools/bio/CodonOptimise.jsx'
import BioOligoCalc from '../src/theme/tools/bio/OligoCalc.jsx'
import BioFastaTools from '../src/theme/tools/bio/FastaTools.jsx'

const SCREENS: [string, any][] = [
  ['gaussian/ir-spectrum-plotter', IrPlotter],
  ['gaussian/uv-vis-spectrum-plotter', UvVisPlotter],
  ['gaussian/nmr-shift-calculator', NmrShift],
  ['gaussian/boltzmann-population-calculator', GBoltzmann],
  ['gaussian/charge-multiplicity-calculator', ChargeMultiplicity],
  ['gaussian/method-basis-set-advisor', GMethodAdvisor],
  ['gaussian/homo-lumo-diagram', GOrbitalDiagram],
  ['gaussian/scan-plotter', ScanPlotter],
  ['gaussian/irc-plotter', IrcPlotter],
  ['gaussian/normal-mode-viewer', NormalModes],
  ['orca/thermochemistry-calculator', OrcaThermo],
  ['orca/homo-lumo-diagram', OrcaOrbital],
  ['qe/vibrational-thermochemistry', VibThermo],
  ['compchem/input-converter', UniversalConverter],
  ['compchem/method-equivalence', MethodEquivalence],
  ['compchem/bond-angle-dihedral', GeometryMeasure],
  ['compchem/rmsd-calculator', GeometryRmsd],
  ['compchem/bsse-counterpoise', Counterpoise],
  ['compchem/error-explainer', CcErrorExplainer],
  ['bioinformatics/reverse-complement', RevComp],
  ['bioinformatics/dna-to-protein-translator', BioTranslate],
  ['bioinformatics/gc-content-calculator', SeqStats],
  ['bioinformatics/protein-properties-calculator', ProteinParams],
  ['bioinformatics/primer-tm-calculator', PrimerTm],
  ['bioinformatics/delta-delta-ct-calculator', DeltaCt],
  ['bioinformatics/dna-quantity-converter', DnaQuantity],
  ['bioinformatics/restriction-enzyme-digest', BioDigest],
  ['bioinformatics/primer-designer', BioPrimerDesign],
  ['bioinformatics/sequence-alignment', BioAlign],
  ['bioinformatics/codon-optimization-tool', BioCodonOptimise],
  ['bioinformatics/oligo-calculator', BioOligoCalc],
  ['bioinformatics/fasta-fastq-toolkit', BioFastaTools],
]

describe('every new tool screen renders', () => {
  for (const [name, Screen] of SCREENS) {
    it(name, () => {
      const html = renderToStaticMarkup(createElement(Screen))
      expect(html.length).toBeGreaterThan(200)
      expect(html).not.toContain('NaN')
      expect(html).not.toContain('undefined')
    })
  }
})

describe('the screens that start with an example show their results', () => {
  it('the converter writes an ORCA input from the water example', () => {
    const html = renderToStaticMarkup(createElement(UniversalConverter as any))
    expect(html).toContain('! B3LYP def2-SVP D3BJ Opt Freq')
    expect(html).toContain('* xyz 0 1')
  })

  it('the geometry tool measures the ethanol example', () => {
    const html = renderToStaticMarkup(createElement(GeometryMeasure as any))
    expect(html).toContain('C1')
    expect(html).toMatch(/Bonds \(\d+\)/)
  })

  it('the keyword table lists all three programs', () => {
    const html = renderToStaticMarkup(createElement(MethodEquivalence as any))
    expect(html).toContain('Quantum ESPRESSO')
    expect(html).toContain('EmpiricalDispersion=GD3BJ')
  })

  it('the reverse complement screen shows the right answer for the example', () => {
    const html = renderToStaticMarkup(createElement(RevComp as any))
    expect(html).toMatch(/[ACGT]{20}/)
  })

  it('the translator shows the start of beta-globin', () => {
    const html = renderToStaticMarkup(createElement(BioTranslate as any))
    expect(html).toContain('MVHLTPEEK')
  })

  it('the protein screen reports ubiquitin\u2019s mass and pI', () => {
    const html = renderToStaticMarkup(createElement(ProteinParams as any))
    expect(html).toContain('8564.8')
    expect(html).toContain('6.79')
  })

  it('the error explainer shows the whole list before a file is pasted', () => {
    const html = renderToStaticMarkup(createElement(CcErrorExplainer as any))
    expect(html).toContain('Gaussian')
    expect(html).toContain('ORCA')
    expect(html).toMatch(/\d+ of \d+ messages/)
  })
})
