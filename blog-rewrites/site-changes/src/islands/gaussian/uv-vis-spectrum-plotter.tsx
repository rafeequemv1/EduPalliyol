import Tool from '@/tools/gaussian/UvVisPlotter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/uv-vis-spectrum-plotter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="uv-vis-spectrum-plotter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
