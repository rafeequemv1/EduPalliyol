import Tool from '@/tools/gaussian/GenEcpBuilder.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/genecp-basis-set-builder: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="genecp-basis-set-builder">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
