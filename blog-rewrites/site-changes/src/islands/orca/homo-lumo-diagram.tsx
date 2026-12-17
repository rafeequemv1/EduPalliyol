import Tool from '@/tools/orca/OrbitalDiagram.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/orca/homo-lumo-diagram: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="orca" slug="homo-lumo-diagram">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
