import Tool from '@/tools/bio/OligoCalc.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/oligo-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="oligo-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
