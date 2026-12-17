import Tool from '@/tools/bio/PrimerTm.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/primer-tm-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="primer-tm-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
