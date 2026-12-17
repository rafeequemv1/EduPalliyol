import Tool from '@/tools/bio/FastaTools.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/fasta-fastq-toolkit: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="fasta-fastq-toolkit">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
