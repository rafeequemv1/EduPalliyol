import Tool from '@/tools/orca/Thermochemistry.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/orca/thermochemistry-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="orca" slug="thermochemistry-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
