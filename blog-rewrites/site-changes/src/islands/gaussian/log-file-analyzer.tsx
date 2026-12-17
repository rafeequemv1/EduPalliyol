import Tool from '@/tools/gaussian/LogAnalyzer.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/log-file-analyzer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="log-file-analyzer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
