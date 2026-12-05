import { page } from "../../bp/scripts/pages/button.js";
import { COLOR, slotButton, slotLabel, label } from "../lib.mjs";
import { bevel, bevelFaces, bevelLabel } from "../ore.mjs";
import { gated } from "./_batch_a.mjs";

const SIZE = [64, 18];
const GAP = 8;
const KIND = { Secondary: "general", Primary: "colored", Danger: "destructive" };

function button(name, slot, offset, size, variant, value) {
  return slotButton(name, slot, offset, size, { faces: bevelFaces(KIND[variant], bevelLabel(value)) });
}

const disabledLook = (value) => bevel("general", "disabled", bevelLabel(value));

export const ui = {
  page,
  build(ctx) {
    const enabled = ctx.slot(page.slots.enabled);
    const rowSize = [page.variants.length * (SIZE[0] + GAP), SIZE[1]];
    const at = (k) => [k * (SIZE[0] + GAP), 0];
    const toggleSize = [96, 18];
    return [
      label("intro", "Secondary, primary and danger. Each press goes to the server.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      gated("live", enabled, "on", rowSize, [0, 14],
        page.variants.map((variant, k) => button(`press${k}`, ctx.slot(page.slots.press + k), at(k), SIZE, variant, variant))),
      gated("off", enabled, "off", rowSize, [0, 14],
        page.variants.map((variant, k) => ({ [`disabled${k}`]: { ...disabledLook(variant), size: SIZE, offset: at(k), anchor_from: "top_left", anchor_to: "top_left" } }))),
      slotLabel("last", ctx.slot(page.slots.last), [0, 40], [200, 9], { color: COLOR.text }),
      gated("disable", enabled, "on", toggleSize, [0, 54], [button("disable_press", ctx.slot(page.slots.toggle), [0, 0], toggleSize, "Secondary", "Disable buttons")]),
      gated("enable", enabled, "off", toggleSize, [0, 54], [button("enable_press", ctx.slot(page.slots.toggle), [0, 0], toggleSize, "Primary", "Enable buttons")]),
      label("disabled_note", "Disabled hides the slot buttons and draws the gray look.", [104, 60], { color: COLOR.dimText, scale: 0.55 }),
    ];
  },
};
