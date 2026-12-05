import { page } from "../../bp/scripts/pages/keybinds.js";
import { COLOR, rect, label, slotLabel, slotButton, whenSlot } from "../lib.mjs";
import { ORE, bevel, bevelFaces, bevelLabel } from "../ore.mjs";
import { focusRing, keyButton, gateOn } from "./_batch_d.mjs";

const ROW_Y = 12;
const ROW_PITCH = 18;
const CELL = [60, 16];
const CELL_X = 124;
const LIST_X = 200;
const LIST_COLS = 6;
const LIST_KEY = [30, 16];
const LIST_PITCH = [32, 18];
const MODE = [42, 16];

function row(ctx, [, name], k) {
  const y = ROW_Y + k * ROW_PITCH;
  return [
    label(`action_${k}`, name, [0, y + 4], { color: COLOR.white, scale: 0.6 }),
    whenSlot(`listen_${k}`, ctx.slot(page.slots.listening), CELL, [CELL_X, y], `l${k}`, focusRing(CELL), 2),
    slotButton(`press_${k}`, ctx.slot(page.keys.action + k), [CELL_X, y], CELL, {
      faces: bevelFaces("general"),
      controls: [
        slotLabel(`key_${k}`, ctx.slot(page.slots.keyText + k), [0, 3], [CELL[0], 9], { color: ORE.textDark, align: "center" }),
        slotLabel(`hint_${k}`, ctx.slot(page.slots.hint + k), [0, 3], [CELL[0], 9], { color: ORE.disabledText, align: "center", scale: 0.55 }),
      ],
    }),
  ];
}

function chosenMode(mode) {
  return {
    type: "panel", size: MODE,
    controls: [
      { face: bevel("colored", "pressed", bevelLabel(mode, { scale: 0.55 })) },
      { line: rect(ORE.white, [MODE[0] - 8, 1], [4, MODE[1] + 1], { layer: 8 }) },
    ],
  };
}

function modes(ctx) {
  const y = ROW_Y + page.actions.length * ROW_PITCH + 6;
  const modeSlot = ctx.slot(page.slots.mode);
  return [
    label("mode_caption", "On conflict", [0, y + 5], { color: COLOR.dimText, scale: 0.55 }),
    ...page.modes.map((mode, k) => keyButton(`mode_${mode}`, ctx.slot(page.keys.mode + k), [60 + k * 44, y], MODE, mode, {
      scale: 0.55,
      extra: [gateOn("chosen", modeSlot, MODE, mode, chosenMode(mode))],
    })),
  ];
}

function picker(ctx) {
  const rows = Math.ceil(page.keyNames.length / LIST_COLS);
  const size = [LIST_COLS * LIST_PITCH[0], rows * LIST_PITCH[1] + 22];
  return whenSlot("picker", ctx.slot(page.slots.picker), size, [LIST_X, ROW_Y], "open", {
    type: "panel", size,
    controls: [
      ...page.keyNames.map((name, k) => keyButton(`pick_${k}`, ctx.slot(page.keys.list + k),
        [(k % LIST_COLS) * LIST_PITCH[0], Math.floor(k / LIST_COLS) * LIST_PITCH[1]], LIST_KEY, name, { scale: 0.5 })),
      keyButton("cancel", ctx.slot(page.keys.cancel), [0, rows * LIST_PITCH[1] + 4], [60, 18], "Cancel"),
    ],
  });
}

export const ui = {
  page,
  build(ctx) {
    return [
      label("intro", "Tap a key box, then pick a key. The pick is shown only, game controls stay the same.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...page.actions.flatMap((action, k) => row(ctx, action, k)),
      ...modes(ctx),
      whenSlot("picker_hint", ctx.slot(page.slots.picker), [190, 20], [LIST_X, ROW_Y + 4], "closed",
        { type: "label", localize: false, text: "Tap a key box to rebind it.", color: COLOR.dimText, font_scale_factor: 0.55, size: [190, 20] }),
      picker(ctx),
    ];
  },
};
