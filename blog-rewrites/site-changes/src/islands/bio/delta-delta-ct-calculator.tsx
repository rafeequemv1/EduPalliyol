import Tool from '@/tools/bio/DeltaCt.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/delta-delta-ct-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="delta-delta-ct-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
