import { page } from "../../bp/scripts/pages/xyslider.js";
import { COLOR, topLeft, label, slotLabel, slotButton, whenSlot } from "../lib.mjs";
import { bevel, well } from "../ore.mjs";

const CELL = 10;
const AREA = page.size * CELL;
const TOP = 12;
const PAD = [1, TOP + 1];

export const ui = {
  page,
  build(ctx) {
    const position = ctx.slot(page.slots.position);
    const cells = [];
    for (let y = 0; y < page.size; y++) {
      for (let x = 0; x < page.size; x++) {
        const index = y * page.size + x;
        const at = [PAD[0] + x * CELL, PAD[1] + y * CELL];
        cells.push(
          whenSlot(`handle_${index}`, position, [CELL, CELL], at, `x${x}y${y}`, bevel("general"), 3),
          slotButton(`cell_${index}`, ctx.slot(page.slots.cell + index), at, [CELL, CELL]),
        );
      }
    }
    return [
      label("intro", "Tap a spot in the square. Each cell is one value pair, 10 by 10.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      { area: well({ size: [AREA + 2, AREA + 2], offset: [0, TOP], ...topLeft, layer: 1 }) },
      ...cells,
      slotLabel("value", ctx.slot(page.slots.valueText), [AREA + 10, TOP + 4], [120, 9], { color: COLOR.text }),
      label("axis_note", "Top left is X 5, Y 5. Values are cell centers.", [AREA + 10, TOP + 18], { color: COLOR.dimText, scale: 0.5 }),
    ];
  },
};
