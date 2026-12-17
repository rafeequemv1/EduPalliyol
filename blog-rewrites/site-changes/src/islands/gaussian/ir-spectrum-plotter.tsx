import Tool from '@/tools/gaussian/IrPlotter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/ir-spectrum-plotter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="ir-spectrum-plotter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
