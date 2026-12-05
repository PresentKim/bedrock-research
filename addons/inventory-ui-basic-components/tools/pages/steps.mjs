import { page } from "../../bp/scripts/pages/steps.js";
import { COLOR, rect, label, slotLabel, whenSlot } from "../lib.mjs";
import { ORE, centeredIcon } from "../ore.mjs";
import { panel, button, disabledButton } from "./_batch_b.mjs";
import { centerLabel } from "./_batch_h.mjs";

const DOT = 15;
const SPACING = 96;
const FIRST = (394 - SPACING * (page.steps.length - 1)) / 2;
const DOT_Y = 20;
const NAME_W = 80;
const BUTTON = [60, 18];
const BUTTON_Y = 100;

const centerX = (k) => FIRST + k * SPACING;
const square = (ring, fill) => [
  { container: rect(ORE.outline, [DOT, DOT], [0, 0], { layer: 1 }) },
  { ring: rect(ring, [DOT - 2, DOT - 2], [1, 1], { layer: 2 }) },
  { fill: rect(fill, [DOT - 4, DOT - 4], [2, 2], { layer: 3 }) },
];

const LOOK = {
  done: {
    name: ORE.text,
    controls: () => [
      { container: rect(ORE.outline, [DOT, DOT], [0, 0], { layer: 1 }) },
      { fill: rect(ORE.vibrant.green, [DOT - 2, DOT - 2], [1, 1], { layer: 2 }) },
      { shine: rect(ORE.white, [DOT - 2, 1], [1, 1], { layer: 3, alpha: 0.2 }) },
      { mark: centeredIcon("check", ORE.white, { layer: 4 }) },
    ],
  },
  current: { name: ORE.text, number: ORE.text, controls: () => square(ORE.white, ORE.surface) },
  pending: { name: ORE.textInput, number: ORE.textInput, controls: () => square(ORE.cardOutline, ORE.card) },
};

function stepBody(k, look) {
  const offsetX = (NAME_W - DOT) / 2;
  const tone = LOOK[look];
  return panel([NAME_W, 32], [0, 0], [
    { dot: panel([DOT, DOT], [offsetX, 0], [
      ...tone.controls(),
      ...(tone.number ? [centerLabel("number", `${k + 1}`, [0, 4], DOT, { color: tone.number, layer: 4 })] : []),
    ]) },
    centerLabel("name", page.steps[k].name, [0, DOT + 6], NAME_W, { color: tone.name }),
  ]);
}

function step(ctx, k) {
  const at = [centerX(k) - NAME_W / 2, DOT_Y];
  return Object.keys(LOOK).map((look) => whenSlot(`step${k}_${look}`, ctx.slot(page.slots.state + k), [NAME_W, 32], at, look, stepBody(k, look)));
}

function line(ctx, k) {
  const at = [centerX(k) + DOT / 2 + 4, DOT_Y + (DOT - 2) / 2];
  const size = [SPACING - DOT - 8, 2];
  return [
    { [`line${k}`]: rect(ORE.card, size, at, { layer: 1 }) },
    whenSlot(`line${k}_done`, ctx.slot(page.slots.line + k), size, at, "on", rect(ORE.vibrant.green, size, [0, 0]), 2),
  ];
}

export const ui = {
  page,
  build(ctx) {
    const backAt = [394 / 2 - BUTTON[0] - 6, BUTTON_Y];
    const nextAt = [394 / 2 + 6, BUTTON_Y];
    return [
      label("intro", "Back and Next move the wizard. The server marks each step.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...page.steps.flatMap((_, k) => step(ctx, k)),
      ...page.steps.slice(0, -1).flatMap((_, k) => line(ctx, k)),
      slotLabel("title", ctx.slot(page.slots.title), [0, 66], [394, 9], { color: COLOR.white, align: "center", scale: 0.7 }),
      slotLabel("text", ctx.slot(page.slots.text), [0, 80], [394, 9], { color: COLOR.dimText, align: "center" }),
      whenSlot("back_on", ctx.slot(page.slots.backState), BUTTON, backAt, "on", panel(BUTTON, [0, 0], [button("back", ctx.slot(page.slots.back), [0, 0], BUTTON, "Back")]), 4),
      whenSlot("back_off", ctx.slot(page.slots.backState), BUTTON, backAt, "off", panel(BUTTON, [0, 0], [disabledButton("back_dim", [0, 0], BUTTON, "Back")]), 4),
      whenSlot("next_on", ctx.slot(page.slots.nextState), BUTTON, nextAt, "on", panel(BUTTON, [0, 0], [
        button("next", ctx.slot(page.slots.next), [0, 0], BUTTON,
          slotLabel("text", ctx.slot(page.slots.nextText), [0, 5], [BUTTON[0], 9], { color: COLOR.white, align: "center", scale: 0.7 }), "primary"),
      ]), 4),
      whenSlot("next_off", ctx.slot(page.slots.nextState), BUTTON, nextAt, "off", panel(BUTTON, [0, 0], [disabledButton("next_dim", [0, 0], BUTTON, "Finished")]), 4),
    ];
  },
};
