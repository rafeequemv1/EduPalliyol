import Tool from '@/tools/gaussian/NmrShift.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/nmr-shift-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="nmr-shift-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
