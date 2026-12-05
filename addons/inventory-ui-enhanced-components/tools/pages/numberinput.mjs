import { page } from "../../bp/scripts/pages/numberinput.js";
import { COLOR, label, slotLabel, slotButton, whenSlot, topLeft } from "../lib.mjs";
import { ORE, KIND, bevel, bevelFaces, well, centeredIcon } from "../ore.mjs";
import { rawText, focusRing, keyButton } from "./_batch_d.mjs";

const H = 24;
const CELL = 24;
const FIELD_W = 100;
const WIDTH = CELL * 2 + FIELD_W;
const PAD_W = 34;
const PAD_H = 18;
const PAD_PITCH = [36, 20];
const PAD_Y = 76;

const signContent = (plus) => ({ offset }) => [{ sign: centeredIcon(plus ? "plus" : "minus", KIND.general.text, { offset }) }];

function stepButton(name, slot, x, plus) {
  return slotButton(name, slot, [x, 12], [CELL, H], { faces: bevelFaces("general", signContent(plus)) });
}

function disabledBody(y) {
  const at = (x, size) => ({ size, offset: [x, 0], ...topLeft });
  return {
    number_disabled: {
      type: "panel", size: [WIDTH, H], offset: [0, y], ...topLeft, layer: 1,
      controls: [
        { minus_cell: bevel("general", "disabled", signContent(false), at(0, [CELL, H])) },
        { field: well({ ...at(CELL, [FIELD_W, H]), alpha: 0.5 }) },
        { plus_cell: bevel("general", "disabled", signContent(true), at(CELL + FIELD_W, [CELL, H])) },
      ],
    },
  };
}

function keypad(ctx) {
  return page.pad.map((key, k) => {
    const wide = key === "0" || key === "ok";
    const col = k === 13 ? 2 : k % 4;
    const row = Math.floor(k / 4);
    const text = key === "back" ? "Back" : key === "ok" ? "OK" : key;
    return keyButton(`pad_${k}`, ctx.slot(page.keys.pad + k), [col * PAD_PITCH[0], PAD_Y + row * PAD_PITCH[1]], [wide ? PAD_W * 2 + 2 : PAD_W, PAD_H], text, { kind: key === "ok" ? "colored" : "general" });
  });
}

export const ui = {
  page,
  build(ctx) {
    const editing = ctx.slot(page.slots.editing);
    return [
      label("intro", "Tap - or + to step. Tap the number to type one on the keypad, then OK.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      { number_field: well({ size: [FIELD_W, H], offset: [CELL, 12], ...topLeft, layer: 1 }) },
      whenSlot("focus", editing, [FIELD_W, H], [CELL, 12], "on", focusRing([FIELD_W, H]), 2),
      rawText("value", ctx.slot(page.slots.value), [CELL + 6, 12 + 9], [FIELD_W - 12, 10], { layer: 6 }),
      stepButton("minus", ctx.slot(page.keys.minus), 0, false),
      slotButton("field", ctx.slot(page.keys.field), [CELL, 12], [FIELD_W, H]),
      stepButton("plus", ctx.slot(page.keys.plus), CELL + FIELD_W, true),
      slotLabel("range", ctx.slot(page.slots.range), [WIDTH + 10, 20], [200, 9], { scale: 0.55 }),
      disabledBody(44),
      rawText("disabled_value", ctx.slot(page.slots.disabledValue), [CELL + 6, 44 + 9], [FIELD_W - 12, 10], { alpha: 0.5, color: ORE.textInput, layer: 6 }),
      label("disabled_caption", "Disabled", [WIDTH + 10, 52], { color: COLOR.dimText, scale: 0.55 }),
      ...keypad(ctx),
    ];
  },
};
