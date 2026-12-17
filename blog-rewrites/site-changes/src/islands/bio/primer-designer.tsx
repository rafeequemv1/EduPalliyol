import Tool from '@/tools/bio/PrimerDesign.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/primer-designer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="primer-designer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
