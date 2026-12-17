import Tool from '@/tools/gaussian/ChargeMultiplicity.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/charge-multiplicity-calculator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="charge-multiplicity-calculator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
