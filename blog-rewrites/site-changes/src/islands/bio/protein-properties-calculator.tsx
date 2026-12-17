import Tool from '@/tools/bio/ProteinParams.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/protein-properties-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="protein-properties-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
