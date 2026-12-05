import { page } from "../../bp/scripts/pages/checkbox.js";
import { COLOR, keyedCell, slotButton, slotLabel, label } from "../lib.mjs";
import { bevel, centeredIcon } from "../ore.mjs";

const SIZE = [14, 14];

const checkMark = (animate) => ({ color, offset }) => [
  { mark: { ...centeredIcon("check", color, { offset }), ...(animate ? { anims: ["@iubc.checkbox_fade_in"] } : {}) } },
];

function body(on, disabled) {
  const state = disabled ? "disabled" : "default";
  return {
    type: "panel", size: SIZE,
    controls: [{ box: on ? bevel("colored", state, checkMark(!disabled)) : bevel("general", state) }],
  };
}

export const ui = {
  page,
  build(ctx) {
    ctx.def("fade_in", { anim_type: "alpha", easing: "linear", from: 0, to: 1, duration: 0.15 });
    const ids = { on: ctx.def("on", body(true, false)), off: ctx.def("off", body(false, false)) };
    const disabledIds = { on: ctx.def("disabled_on", body(true, true)) };
    return [
      label("intro", "Tap the box or its label. The server answers with the new state.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      keyedCell("check", ctx.slot(page.slots.state), SIZE, [0, 16], ids),
      slotLabel("check_label", ctx.slot(page.slots.label), [19, 19], [80, 9], { color: COLOR.text }),
      slotButton("check_press", ctx.slot(page.slots.press), [0, 16], [90, 14]),
      keyedCell("check_disabled", ctx.slot(page.slots.disabledState), SIZE, [0, 36], disabledIds),
      label("disabled_label", "Disabled", [19, 39], { color: COLOR.dimText }),
    ];
  },
};
