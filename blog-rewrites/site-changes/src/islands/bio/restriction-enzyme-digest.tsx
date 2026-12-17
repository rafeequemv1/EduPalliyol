import Tool from '@/tools/bio/Digest.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/restriction-enzyme-digest: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="restriction-enzyme-digest">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
