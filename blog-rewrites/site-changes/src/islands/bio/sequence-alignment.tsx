import Tool from '@/tools/bio/Align.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/sequence-alignment: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="sequence-alignment">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
