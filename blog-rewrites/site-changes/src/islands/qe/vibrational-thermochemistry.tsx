import Tool from '@/tools/qe/VibThermo.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/quantumespresso/vibrational-thermochemistry: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="qe" slug="vibrational-thermochemistry">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
