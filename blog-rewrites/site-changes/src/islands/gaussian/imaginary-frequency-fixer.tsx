import Tool from '@/tools/gaussian/ImaginaryFixer.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/imaginary-frequency-fixer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="imaginary-frequency-fixer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
