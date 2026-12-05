import { page } from "../../bp/scripts/pages/segment.js";
import { COLOR, rect, slotButton, slotLabel, label } from "../lib.mjs";
import { ORE, bevel, bevelFaces, bevelLabel } from "../ore.mjs";
import { group, gated } from "./_batch_a.mjs";

const SIZE = [56, 18];
const STEP = SIZE[0] - 1;
const LINE = 26;
const CELL = [SIZE[0], SIZE[1] + 2];

const placed = (body, layer = 1) => ({ ...body, size: SIZE, offset: [0, 0], anchor_from: "top_left", anchor_to: "top_left", layer });

const selectedLook = (value) => [
  { face: placed(bevel("colored", "pressed", bevelLabel(value))) },
  { line: rect(ORE.white, [LINE, 1], [(SIZE[0] - LINE) / 2, SIZE[1] + 1], { layer: 1 }) },
];

function segment(name, labels, at, cell) {
  return labels.map((value, k) => cell(`${name}${k}`, value, k, [at[0] + k * STEP, at[1]]));
}

export const ui = {
  page,
  build(ctx) {
    const selected = ctx.slot(page.slots.selected);
    const live = segment("seg", page.options.map((o) => o.label), [0, 16], (name, value, k, offset) => [
      slotButton(`${name}_press`, ctx.slot(page.slots.press + k), offset, SIZE, { faces: bevelFaces("general", bevelLabel(value)) }),
      gated(`${name}_on`, selected, page.options[k].value, CELL, offset, selectedLook(value), 6),
    ]).flat();
    const disabled = segment("dis", page.disabledOptions, [0, 0], (name, value, k, offset) => ({
      [name]: k === 0
        ? group(CELL, selectedLook(value), { offset, layer: 2, alpha: 0.5, propagate_alpha: true })
        : group(CELL, [{ face: placed(bevel("general", "disabled", bevelLabel(value))) }], { offset, layer: 1 }),
    }));
    return [
      label("intro", "Tap a segment. The server writes the selected value.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...live,
      slotLabel("selected_text", ctx.slot(page.slots.text), [0, 40], [160, 9], { color: COLOR.text }),
      label("disabled_caption", "Disabled", [0, 58], { color: COLOR.dimText, scale: 0.55 }),
      { disabled: group([page.disabledOptions.length * STEP + 1, CELL[1]], disabled, { offset: [40, 54], layer: 1 }) },
    ];
  },
};
