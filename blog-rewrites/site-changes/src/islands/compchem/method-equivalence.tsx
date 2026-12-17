import Tool from '@/tools/compchem/MethodEquivalence.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/method-equivalence: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="method-equivalence">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
