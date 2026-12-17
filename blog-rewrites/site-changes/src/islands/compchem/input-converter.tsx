import Tool from '@/tools/compchem/UniversalConverter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/computational-chemistry/input-converter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="compchem" slug="input-converter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
