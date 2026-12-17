import Tool from '@/tools/bio/RevComp.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/reverse-complement: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="reverse-complement">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
