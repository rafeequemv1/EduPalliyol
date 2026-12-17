import Tool from '@/tools/compchem/GeometryRmsd.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/rmsd-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="rmsd-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
