import { page } from "../../bp/scripts/pages/tabs.js";
import { COLOR, rect, keyedCell, slotButton, label } from "../lib.mjs";
import { ORE, bevel, bevelFaces, bevelLabel } from "../ore.mjs";
import { group, gated } from "./_batch_a.mjs";

const SIZE = [56, 18];
const TOP = 14;
const LINE = 26;
const CELL = [SIZE[0], SIZE[1] + 2];
const PANEL = [394, 100];
const PANEL_AT = [0, TOP + CELL[1] + 4];

const placed = (body) => ({ ...body, size: SIZE, offset: [0, 0], anchor_from: "top_left", anchor_to: "top_left", layer: 1 });

const selectedLook = (value) => [
  { face: placed(bevel("colored", "pressed", bevelLabel(value))) },
  { line: rect(ORE.white, [LINE, 1], [(SIZE[0] - LINE) / 2, SIZE[1] + 1], { layer: 1 }) },
];

const tabPanel = (tab) => group(PANEL, tab.lines.map((line, k) => label(`line${k}`, line, [0, k * 12], { color: COLOR.white, scale: 0.7 })));

export const ui = {
  page,
  build(ctx) {
    const active = ctx.slot(page.slots.active);
    const ids = Object.fromEntries(page.tabs.map((tab) => [tab.id, ctx.def(tab.id, tabPanel(tab))]));
    const links = page.tabs.flatMap((tab, k) => {
      const at = [k * (SIZE[0] - 1), TOP];
      return [
        slotButton(`tab${k}_press`, ctx.slot(page.slots.press + k), at, SIZE, { faces: bevelFaces("general", bevelLabel(tab.label)) }),
        gated(`tab${k}_on`, active, tab.id, CELL, at, selectedLook(tab.label), 6),
      ];
    });
    return [
      label("intro", "Tap a tab. The server writes the active id and the panel is rebuilt.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...links,
      { locked: group(SIZE, [{ face: placed(bevel("general", "disabled", bevelLabel(page.disabledLabel))) }], { offset: [page.tabs.length * (SIZE[0] - 1), TOP], layer: 1 }) },
      keyedCell("panel", active, PANEL, PANEL_AT, ids),
    ];
  },
};
