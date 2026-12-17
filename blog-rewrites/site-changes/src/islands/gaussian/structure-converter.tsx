import Tool from '@/tools/gaussian/StructureConverter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/structure-converter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="structure-converter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
