import { page } from "../../bp/scripts/pages/carousel.js";
import { COLOR, rect, label, slotLabel, slotButton, whenSlot, keyedCell, topLeft } from "../lib.mjs";
import { ORE, bevel, bevelFaces, card, well, centeredIcon } from "../ore.mjs";
import { FULL, panel, button, textBody } from "./_batch_b.mjs";

const ARROW = 18;
const VIEW = [264, 60];
const STAGE_X = (394 - (ARROW + 4 + VIEW[0] + 4 + ARROW)) / 2;
const STAGE_Y = 20;
const VIEW_X = STAGE_X + ARROW + 4;
const ARROW_Y = STAGE_Y + (VIEW[1] - ARROW) / 2;
const SLIDE = VIEW[0] / page.perPage;
const DOTS_Y = STAGE_Y + VIEW[1] + 7;
const DOT = 6;
const DOT_CELL = 10;
const DOTS_X = (394 - page.pages * DOT_CELL) / 2;

const V = ORE.vibrant;
const TINTS = [V.green, V.blue, V.red, V.yellow, V.purple, V.turquoise, V.orange];

function slides(p) {
  const first = (p - 1) * page.perPage;
  const count = Math.min(page.perPage, page.items - first);
  return Array.from({ length: count }, (_, k) => ({
    [`slide${first + k}`]: panel([SLIDE - 8, VIEW[1] - 2], [k * SLIDE + 4, 0], [
      { frame: card("default") },
      { art: rect(TINTS[first + k], [SLIDE - 14, 36], [3, 3], { layer: 5 }) },
      { art_shine: rect(ORE.white, [SLIDE - 14, 1], [3, 3], { layer: 6, alpha: 0.2 }) },
      { name: textBody(`Slide ${first + k + 1}`, [6, 44], { scale: 0.65, color: ORE.text, layer: 6 }) },
    ]),
  }));
}

function track(ctx) {
  const ids = {};
  for (let p = 1; p <= page.pages; p++) {
    for (const [dir, from] of [["n", null], ["f", [VIEW[0], 0]], ["b", [-VIEW[0], 0]]]) {
      const anims = from ? [ctx.def(`slide_${dir}`, { anim_type: "offset", easing: "out_cubic", from, to: [0, 0], duration: 0.25 })] : [];
      ids[`p${p}${dir}`] = ctx.def(`page${p}${dir}`, panel(VIEW, [0, 0], slides(p), anims.length ? { anims } : {}));
    }
  }
  return [
    { stage: { ...well(), size: [VIEW[0] + 4, VIEW[1] + 6], offset: [VIEW_X - 2, STAGE_Y - 4], ...topLeft, layer: 1 } },
    {
      view: {
        type: "panel", size: VIEW, offset: [VIEW_X, STAGE_Y], ...topLeft, clips_children: true, layer: 2,
        controls: [keyedCell("track", ctx.slot(page.slots.track), VIEW, [0, 0], ids, 1)],
      },
    },
  ];
}

function arrow(ctx, name, dir, slot, stateSlot, x) {
  const at = [x, ARROW_Y];
  const mark = dir === "left" ? "chevronLeft" : "chevronRight";
  const content = ({ color, offset }) => [{ chevron: centeredIcon(mark, color, { offset }) }];
  return [
    whenSlot(`${name}_on`, ctx.slot(stateSlot), [ARROW, ARROW], at, "on", panel([ARROW, ARROW], [0, 0], [
      slotButton(`${name}_press`, ctx.slot(slot), [0, 0], [ARROW, ARROW], { faces: bevelFaces("general", content) }),
    ])),
    whenSlot(`${name}_off`, ctx.slot(stateSlot), [ARROW, ARROW], at, "off", panel([ARROW, ARROW], [0, 0], [
      { face: bevel("general", "disabled", content) },
    ])),
  ];
}

function dots(ctx) {
  return Array.from({ length: page.pages }, (_, k) => {
    const x = DOTS_X + (DOT_CELL - DOT) / 2 + k * DOT_CELL;
    return [
      { [`dot${k}_edge`]: rect(ORE.cardOutline, [DOT, DOT], [x, DOTS_Y], { layer: 2 }) },
      { [`dot${k}`]: rect(ORE.card, [DOT - 2, DOT - 2], [x + 1, DOTS_Y + 1], { layer: 3 }) },
      whenSlot(`dot${k}_current`, ctx.slot(page.slots.current), [DOT, DOT], [x, DOTS_Y], `p${k + 1}`, rect(ORE.white, [DOT, DOT], [0, 0]), 4),
      slotButton(`dot${k}_press`, ctx.slot(page.slots.dot + k), [DOTS_X + k * DOT_CELL, DOTS_Y - 2], [DOT_CELL, 10]),
    ];
  }).flat();
}

export const ui = {
  page,
  build(ctx) {
    return [
      label("intro", "Tap the arrows or a dot. The server picks the page and the track slides.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...arrow(ctx, "prev", "left", page.slots.prev, page.slots.prevState, STAGE_X),
      ...track(ctx),
      ...arrow(ctx, "next", "right", page.slots.next, page.slots.nextState, VIEW_X + VIEW[0] + 4),
      ...dots(ctx),
      slotLabel("page_text", ctx.slot(page.slots.pageText), [VIEW_X, DOTS_Y + 11], [VIEW[0], 9], { color: COLOR.text, align: "center" }),
      button("loop", ctx.slot(page.slots.loop), [VIEW_X, DOTS_Y + 26], [80, 18],
        slotLabel("text", ctx.slot(page.slots.loopText), [0, 5], [80, 9], { color: COLOR.darkText, align: "center", scale: 0.7 })),
      label("loop_caption", "Loop on: the arrows wrap around the ends.", [VIEW_X + 88, DOTS_Y + 31], { color: COLOR.dimText, scale: 0.5 }),
    ];
  },
};
