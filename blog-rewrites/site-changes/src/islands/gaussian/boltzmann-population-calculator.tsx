import Tool from '@/tools/gaussian/Boltzmann.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/boltzmann-population-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="boltzmann-population-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
