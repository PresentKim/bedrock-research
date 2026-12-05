import { page } from "../../bp/scripts/pages/toggle.js";
import { COLOR, rect, thumb, keyedCell, slotButton, slotLabel, label } from "../lib.mjs";
import { ORE, KIND, bevel } from "../ore.mjs";

const SIZE = [32, 17];
const TRACK = [32, 15];
const TRACK_Y = 2;
const FACE = [TRACK[0] - 1, TRACK[1] - 2];
const MARK_DISABLED = [0.4, 0.4, 0.4];

function track(on, disabled) {
  const face = disabled ? ORE.disabledFace : on ? COLOR.green : ORE.offFace;
  const edge = on ? KIND.colored.edge : ORE.offEdge;
  const faceX = on ? 1 : 0;
  const markOn = disabled ? MARK_DISABLED : COLOR.white;
  const markOff = disabled ? MARK_DISABLED : ORE.wellInset;
  return [
    { outline: rect(disabled ? ORE.offFace : ORE.outline, TRACK, [0, TRACK_Y], { layer: 1 }) },
    ...(disabled ? [] : [{ edge: rect(edge, FACE, [faceX, TRACK_Y + 1], { layer: 2 }) }]),
    { face: rect(face, disabled ? FACE : [FACE[0] - 2, FACE[1] - 2], disabled ? [faceX, TRACK_Y + 1] : [faceX + 1, TRACK_Y + 2], { layer: 3 }) },
    ...(on
      ? [{ on_bar: rect(markOn, [1, 6], [8, 6], { layer: 4 }) }]
      : [
          { ring_top: rect(markOff, [4, 1], [22, 6], { layer: 4 }) },
          { ring_bottom: rect(markOff, [4, 1], [22, 11], { layer: 4 }) },
          { ring_left: rect(markOff, [1, 4], [21, 7], { layer: 4 }) },
          { ring_right: rect(markOff, [1, 4], [26, 7], { layer: 4 }) },
        ]),
  ];
}

function body(on, disabled) {
  const handleAt = on ? [15, 0] : [0, 0];
  const handle = disabled
    ? { type: "panel", size: [17, 17], offset: handleAt, anchor_from: "top_left", anchor_to: "top_left", layer: 5, controls: [{ face: bevel("general", "disabled") }] }
    : thumb([17, 17], handleAt, { anims: [`@iubc.toggle_${on ? "slide_on" : "slide_off"}`] });
  return {
    type: "panel", size: SIZE,
    controls: [...track(on, disabled), { thumb: handle }],
  };
}

export const ui = {
  page,
  build(ctx) {
    ctx.def("slide_on", { anim_type: "offset", easing: "out_cubic", from: [0, 0], to: [15, 0], duration: 0.18 });
    ctx.def("slide_off", { anim_type: "offset", easing: "out_cubic", from: [15, 0], to: [0, 0], duration: 0.18 });
    const ids = { on: ctx.def("on", body(true, false)), off: ctx.def("off", body(false, false)) };
    const disabledIds = { on: ctx.def("disabled_on", body(true, true)) };
    return [
      label("intro", "Tap the toggle. The server flips the value and the thumb slides.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      keyedCell("toggle", ctx.slot(page.slots.state), SIZE, [0, 16], ids),
      slotButton("toggle_press", ctx.slot(page.slots.press), [0, 16], SIZE),
      slotLabel("toggle_value", ctx.slot(page.slots.state), [40, 22], [60, 9], { prefix: "value " }),
      label("disabled_caption", "Disabled", [120, 22], { color: COLOR.dimText, scale: 0.55 }),
      keyedCell("toggle_disabled", ctx.slot(page.slots.disabledState), SIZE, [160, 16], disabledIds),
    ];
  },
};
