import { page } from "../../bp/scripts/pages/pagination.js";
import { COLOR, rect, keyedCell, slotButton, slotLabel, label } from "../lib.mjs";
import { ORE, bevel, bevelFaces, card, centeredIcon } from "../ore.mjs";
import { text, face, faces, group, gated } from "./_batch_a.mjs";

const CELL = [16, 16];
const PITCH = CELL[0] + 2;
const TOP = 16;
const UNDERLINE = 8;
const ICON = { left: "chevronLeft", right: "chevronRight" };

const cellBody = (n, current) => group(CELL, [
  ...(current
    ? [
        { fill: rect(ORE.card, CELL, [0, 0], { layer: 1 }) },
        { underline: rect(ORE.white, [UNDERLINE, 1], [(CELL[0] - UNDERLINE) / 2, CELL[1] - 1], { layer: 2 }) },
      ]
    : [{ card: { ...card(), size: CELL, offset: [0, 0], anchor_from: "top_left", anchor_to: "top_left", layer: 1 } }]),
  { number: text(`${n}`, COLOR.white, { layer: 6 }) },
]);

const hoverFaces = () => faces(face([]), face([{ glow: rect(ORE.white, CELL, [0, 0], { layer: 1, alpha: 0.1 }) }]));

const mark = (side) => ({ color, offset }) => [{ mark: centeredIcon(ICON[side], color, { offset }) }];

function arrow(name, side, buttonSlot, stateSlot, x) {
  return [
    gated(`${name}_on`, stateSlot, "on", CELL, [x, TOP], [
      slotButton(`${name}_press`, buttonSlot, [0, 0], CELL, { faces: bevelFaces("general", mark(side)) }),
    ]),
    gated(`${name}_off`, stateSlot, "off", CELL, [x, TOP], [
      { look: { ...bevel("general", "disabled", mark(side)), size: CELL, offset: [0, 0], anchor_from: "top_left", anchor_to: "top_left", layer: 1 } },
    ]),
  ];
}

export const ui = {
  page,
  build(ctx) {
    const ids = {};
    for (let n = 1; n <= page.count; n++) {
      ids[`p${n}`] = ctx.def(`p${n}`, cellBody(n, false));
      ids[`c${n}`] = ctx.def(`c${n}`, cellBody(n, true));
    }
    const cells = Array.from({ length: page.length }, (_, k) => {
      const x = (k + 1) * PITCH;
      return [
        keyedCell(`cell${k}`, ctx.slot(page.slots.cellKey + k), CELL, [x, TOP], ids),
        slotButton(`cell${k}_press`, ctx.slot(page.slots.cell + k), [x, TOP], CELL, { faces: hoverFaces() }),
      ];
    }).flat();
    return [
      label("intro", "Tap a number or an arrow. The server writes each cell.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...arrow("prev", "left", ctx.slot(page.slots.prev), ctx.slot(page.slots.prevState), 0),
      ...cells,
      ...arrow("next", "right", ctx.slot(page.slots.next), ctx.slot(page.slots.nextState), (page.length + 1) * PITCH),
      slotLabel("page_text", ctx.slot(page.slots.text), [0, TOP + 22], [160, 9], { color: COLOR.text }),
    ];
  },
};
