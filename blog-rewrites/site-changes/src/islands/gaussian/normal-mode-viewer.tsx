import Tool from '@/tools/gaussian/NormalModes.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/normal-mode-viewer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="normal-mode-viewer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
