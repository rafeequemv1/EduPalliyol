import Tool from '@/tools/gaussian/ErrorExplainer.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/error-termination-explainer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="error-termination-explainer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
