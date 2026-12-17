import Tool from '@/tools/bio/DnaQuantity.jsx';
import {ToolLayout} from '@/screens/tools/ToolLayout.jsx';

import {island} from '../route';

/** /tools/bioinformatics/dna-quantity-converter: the tool, its how-to and questions. */
function Screen() {
  return (
    <ToolLayout set="bioinformatics" slug="dna-quantity-converter">
      <Tool />
    </ToolLayout>
  );
}

export default island(Screen);
