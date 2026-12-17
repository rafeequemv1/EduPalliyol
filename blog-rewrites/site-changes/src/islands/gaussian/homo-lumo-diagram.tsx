import Tool from '@/tools/gaussian/OrbitalDiagram.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/homo-lumo-diagram: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="homo-lumo-diagram">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
