import Tool from '@/tools/bio/SeqStats.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/gc-content-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="gc-content-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
