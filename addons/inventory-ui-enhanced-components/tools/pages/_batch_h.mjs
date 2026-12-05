import { COLOR, topLeft } from "../lib.mjs";
import { ORE } from "../ore.mjs";

export const BADGE_RED = ORE.vibrant.red;

export function centerLabel(name, text, offset, width, { scale = 0.6, color = COLOR.text, layer = 3 } = {}) {
  return {
    [name]: {
      type: "label", localize: false, text, color, ...topLeft, offset, size: [width, Math.ceil(10 * scale)],
      font_scale_factor: scale, text_alignment: "center", layer,
    },
  };
}
