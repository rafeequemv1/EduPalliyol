import Tool from '@/tools/gaussian/JobScriptGenerator.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/job-script-generator: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="job-script-generator">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
