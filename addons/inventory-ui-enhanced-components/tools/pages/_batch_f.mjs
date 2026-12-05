import { CLEAN, rect, slotWrap, slotText, view, whenSlot } from "../lib.mjs";
import { FULL, panel, box, centerText } from "./_batch_b.mjs";
import { ORE, well } from "../ore.mjs";

export const TINT = {
  amber: ORE.vibrant.orange,
  red: ORE.vibrant.red,
};

export function gate(name, slot, value, size, offset, controls, layer = 3) {
  return whenSlot(name, slot, size, offset, value, panel(size, [0, 0], controls), layer);
}

export function badge(name, size, offset, text, { fill = ORE.card, border = ORE.outline, color = ORE.text, scale = 0.55, layer = 2 } = {}) {
  return { [name]: panel(size, offset, [{ frame: box(FULL, [0, 0], fill, border) }, centerText(text, color, scale, [0, 0])], { layer }) };
}

export function dot(name, offset, color, layer = 4) {
  return { [name]: panel([5, 5], offset, [{ ring: rect(ORE.outline, [5, 5], [0, 0], { layer: 1 }) }, { fill: rect(color, [3, 3], [1, 1], { layer: 2 }) }], { layer }) };
}

export function figure(name, slot, cell, doll, offset) {
  return {
    [name]: panel(cell, offset, [
      { back: well({ layer: 1 }) },
      slotWrap("doll", [doll, doll], [(cell[0] - doll) / 2, 3], {
        renderer: {
          type: "custom", renderer: "live_horse_renderer", size: [doll, doll], collection_index: slot, layer: 1,
          bindings: [slotText, view(CLEAN, "#entity_id")],
        },
      }, 5),
    ], { clips_children: true, layer: 3 }),
  };
}
