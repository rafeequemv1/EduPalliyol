import Tool from '@/tools/gaussian/IrcPlotter.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/gaussian/irc-plotter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="gaussian" slug="irc-plotter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
