import Tool from '@/tools/gaussian/ScanPlotter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/scan-plotter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="scan-plotter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
