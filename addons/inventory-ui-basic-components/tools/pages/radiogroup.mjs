import { page } from "../../bp/scripts/pages/radiogroup.js";
import { COLOR, rect, slotButton, slotLabel, label } from "../lib.mjs";
import { ORE, KIND } from "../ore.mjs";
import { DIM, face, faces, group, gated } from "./_batch_a.mjs";

const ROW = [120, 28];
const TOP = 14;
const BOX = 14;
const BOX_AT = [3, 7];
const DOT = 2;
const DOT_SHADES = [[0, 0, "#E6E8EB"], [1, 0, "#FFFFFF"], [0, 1, "#D0D1D4"], [1, 1, "#E6E8EB"]];

const shade = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);

const square = (faceColor, edgeColor, layer) => [
  { outer: rect(ORE.outline, [BOX, BOX], BOX_AT, { layer }) },
  { edge: rect(edgeColor, [BOX - 2, BOX - 2], [BOX_AT[0] + 1, BOX_AT[1] + 1], { layer: layer + 1 }) },
  { face: rect(faceColor, [BOX - 4, BOX - 4], [BOX_AT[0] + 2, BOX_AT[1] + 2], { layer: layer + 2 }) },
];

const off = (faceColor = KIND.off.face) => square(faceColor, KIND.off.edge, 1);

const dotStart = (axis) => BOX_AT[axis] + (BOX - 2 * DOT) / 2;

const on = () => [
  ...square(KIND.colored.face, KIND.colored.edge, 1),
  ...DOT_SHADES.map(([x, y, color], k) => ({ [`dot${k}`]: rect(shade(color), [DOT, DOT], [dotStart(0) + x * DOT, dotStart(1) + y * DOT], { layer: 4 }) })),
];

const rowLabel = (name, value, y) => label(name, value, [BOX_AT[0] + BOX + 9, y + 10], { color: COLOR.white, scale: 0.7 });

export const ui = {
  page,
  build(ctx) {
    const selected = ctx.slot(page.slots.selected);
    const rows = page.options.flatMap((option, k) => {
      const y = TOP + k * ROW[1];
      return [
        { [`off${k}`]: group(ROW, off(), { offset: [0, y], layer: 1 }) },
        rowLabel(`label${k}`, option.label, y),
        slotButton(`press${k}`, ctx.slot(page.slots.press + k), [0, y], ROW, {
          faces: faces(face([]), face(off(KIND.off.hover)), face([])),
        }),
        gated(`on${k}`, selected, option.value, ROW, [0, y], on(), 6),
      ];
    });
    const disabledY = TOP + page.options.length * ROW[1];
    return [
      label("intro", "Tap a row. The server writes the selected value.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...rows,
      { disabled: group(ROW, [...off(), rowLabel("disabled_label", page.disabledLabel, 0)], { offset: [0, disabledY], layer: 1, ...DIM(0.5) }) },
      slotLabel("selected_text", ctx.slot(page.slots.text), [140, TOP + 10], [120, 9], { color: COLOR.text }),
    ];
  },
};
