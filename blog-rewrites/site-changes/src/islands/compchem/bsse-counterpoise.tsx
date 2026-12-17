import Tool from '@/tools/compchem/Counterpoise.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/bsse-counterpoise: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="bsse-counterpoise">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
