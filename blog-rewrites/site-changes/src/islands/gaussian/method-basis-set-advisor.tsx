import Tool from '@/tools/gaussian/MethodAdvisor.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/method-basis-set-advisor: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="method-basis-set-advisor">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
