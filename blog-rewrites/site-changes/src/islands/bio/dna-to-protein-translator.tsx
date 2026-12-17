import Tool from '@/tools/bio/Translate.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/dna-to-protein-translator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="dna-to-protein-translator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
