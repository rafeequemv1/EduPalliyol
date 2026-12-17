import Tool from '@/tools/compchem/GeometryMeasure.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/bond-angle-dihedral: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="bond-angle-dihedral">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
