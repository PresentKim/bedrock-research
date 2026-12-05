import { page } from "../../bp/scripts/pages/stepper.js";
import { COLOR, slotButton, slotLabel, label } from "../lib.mjs";
import { bevel, bevelFaces, well, centeredIcon } from "../ore.mjs";
import { text, group, gated } from "./_batch_a.mjs";

const SIZE = [120, 18];
const CELL = [18, 18];
const FIELD = [SIZE[0] - 2 * CELL[0] - 2, SIZE[1]];
const LEFT = 90;
const ICON = { left: "chevronLeft", right: "chevronRight" };

const arrowAt = (side) => [side === "left" ? 0 : SIZE[0] - CELL[0], 0];

const mark = (side) => ({ color, offset }) => [{ mark: centeredIcon(ICON[side], color, { offset }) }];

const placed = (body, offset, layer = 1) => ({ ...body, size: CELL, offset, anchor_from: "top_left", anchor_to: "top_left", layer });

function arrow(name, side, buttonSlot, stateSlot, y) {
  const [x] = arrowAt(side);
  const at = [LEFT + x, y];
  return [
    gated(`${name}_on`, stateSlot, "on", CELL, at, [
      slotButton(`${name}_press`, buttonSlot, [0, 0], CELL, { faces: bevelFaces("general", mark(side)) }),
    ], 4),
    gated(`${name}_off`, stateSlot, "off", CELL, at, [{ dim: placed(bevel("general", "disabled", mark(side)), [0, 0]) }], 4),
  ];
}

const field = (offset, extra = {}) => ({ ...well(), size: FIELD, offset, anchor_from: "top_left", anchor_to: "top_left", ...extra });

export const ui = {
  page,
  build(ctx) {
    const rows = page.steppers.flatMap((s, k) => {
      const y = 16 + k * 24;
      const display = (n) => ctx.slot(n + page.stride.display * k);
      const button = (n) => ctx.slot(n + page.stride.button * k);
      return [
        label(`caption${k}`, `${s.caption}${s.loop ? " (loop)" : ""}`, [0, y + 5], { color: COLOR.dimText, scale: 0.55 }),
        { [`frame${k}`]: field([LEFT + CELL[0] + 1, y], { layer: 1 }) },
        slotLabel(`value${k}`, display(page.slots.value), [LEFT + CELL[0], y + 6], [FIELD[0] + 2, 9], { color: COLOR.white, scale: 0.7, align: "center", layer: 5 }),
        ...arrow(`prev${k}`, "left", button(page.slots.prev), display(page.slots.prevState), y),
        ...arrow(`next${k}`, "right", button(page.slots.next), display(page.slots.nextState), y),
      ];
    });
    const disabledY = 16 + page.steppers.length * 24;
    return [
      label("intro", "Tap the arrows. The server writes the value and blocks the ends.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...rows,
      label("disabled_caption", "Disabled", [0, disabledY + 5], { color: COLOR.dimText, scale: 0.55 }),
      {
        disabled: group(SIZE, [
          { prev: placed(bevel("general", "disabled", mark("left")), arrowAt("left")) },
          { field: field([CELL[0] + 1, 0], { layer: 1 }) },
          { next: placed(bevel("general", "disabled", mark("right")), arrowAt("right")) },
          { value: text("Normal", COLOR.dimText, { offset: [0, 1], layer: 5 }) },
        ], { offset: [LEFT, disabledY], layer: 1 }),
      },
    ];
  },
};
