import Tool from '@/tools/gaussian/InputGenerator.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/input-generator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="input-generator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
