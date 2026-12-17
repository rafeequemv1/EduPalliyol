import Tool from '@/tools/gaussian/Thermochemistry.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/thermochemistry-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="thermochemistry-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
