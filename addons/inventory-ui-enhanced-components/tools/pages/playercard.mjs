import { page } from "../../bp/scripts/pages/playercard.js";
import { COLOR, label, slotLabel } from "../lib.mjs";
import { ORE, card, divider, slotHeading } from "../ore.mjs";
import { panel, button } from "./_batch_b.mjs";
import { TINT, gate, dot, figure } from "./_batch_f.mjs";

const CARD = [260, 112];
const X = 74;
const DOT = { online: ORE.vibrant.green, away: TINT.amber, busy: TINT.red };

export const ui = {
  page,
  build(ctx) {
    const at = (name) => ctx.slot(page.slots[name]);
    const dots = page.statuses.map((s) => gate(`dot_${s.key}`, at("statusKey"), s.key, [5, 5], [X, 28], [dot("dot", [0, 0], DOT[s.key])], 6));
    return [
      label("intro", "Your live figure, name and status come from the server.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      {
        card: panel(CARD, [0, 14], [
          { back: card("default", { layer: 1 }) },
          figure("figure", at("entity"), [60, 100], 44, [6, 6]),
          slotHeading("name", at("name"), [X, 9], [180, 12], { scale: 1.0, layer: 6 }),
          ...dots,
          slotLabel("status_text", at("statusText"), [X + 8, 27], [100, 9], { color: ORE.text, scale: 0.65, layer: 6 }),
          slotLabel("level", at("level"), [X, 40], [180, 9], { color: ORE.textSecondary, scale: 0.6, layer: 6 }),
          { divider: divider(CARD[0] - X - 8, [X, 53], { layer: 6 }) },
          label("activity_caption", "Activity", [X, 60], { color: ORE.textInput, scale: 0.5, layer: 6 }),
          slotLabel("activity", at("activity"), [X, 69], [180, 9], { color: ORE.text, scale: 0.6, layer: 6 }),
          button("wave", at("wave"), [X, 86], [60, 18], "Wave"),
          button("status", at("status"), [X + 66, 86], [100, 18], "Change status", "primary"),
        ], { layer: 1 }),
      },
      label("note", "Wave plays an arm animation on you and the figure. Change status cycles Online, Away and Busy.", [272, 18], { color: COLOR.dimText, scale: 0.55, size: [120, 60] }),
    ];
  },
};
