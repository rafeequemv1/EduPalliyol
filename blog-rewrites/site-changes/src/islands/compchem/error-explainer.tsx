import Tool from '@/tools/compchem/ErrorExplainer.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/error-explainer: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="error-explainer">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
