import Tool from '@/tools/bio/CodonOptimise.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/codon-optimization-tool: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="codon-optimization-tool">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
