import { page } from "../../bp/scripts/pages/dropdown.js";
import { COLOR, rect, label, slotLabel, slotButton, whenSlot } from "../lib.mjs";
import { ORE, bevel, bevelFaces, navRow, icon } from "../ore.mjs";
import { panel, frame, textBody } from "./_batch_b.mjs";

const W = 120;
const H = 18;
const ROW = 15;
const TOP = 24;
const LIST_Y = TOP + H + 1;
const AREA = [394, 168];
const CHEVRON_AT = [W - 14, 7];

const chevronDown = ({ color, offset }) => [{ chevron: icon("chevronDown", [CHEVRON_AT[0] + offset[0], CHEVRON_AT[1] + offset[1]], color) }];

function optionRow(ctx, option, k) {
  const y = LIST_Y + 1 + k * ROW;
  if (option.disabled) return [label(`option_${option.value}`, option.label, [7, y + 4], { scale: 0.65, color: ORE.offFace, layer: 5 })];
  return [
    whenSlot(`selected_${option.value}`, ctx.slot(page.slots.selected), [W - 2, ROW], [1, y], option.value, { ...navRow("selected"), size: [W - 2, ROW] }),
    slotButton(`option_${option.value}`, ctx.slot(page.slots.option + k), [1, y], [W - 2, ROW], {
      faces: [
        { default: navRow("default") },
        { hover: navRow("hover") },
        { pressed: navRow("pressed") },
      ],
      controls: [label("text", option.label, [6, 4], { scale: 0.65, color: COLOR.white })],
    }),
  ];
}

function list(ctx) {
  const size = [W, page.options.length * ROW + 2];
  return whenSlot("list", ctx.slot(page.slots.open), AREA, [0, 0], "open", panel(AREA, [0, 0], [
    slotButton("outside", ctx.slot(page.slots.outside), [0, 0], AREA, { layer: 1 }),
    {
      list_box: panel(size, [0, LIST_Y], [
        { container: rect(ORE.outline, size, [0, 0], { layer: 1 }) },
        { body: rect(ORE.surface, [W - 2, size[1] - 2], [1, 1], { layer: 2 }) },
      ], { layer: 2 }),
    },
    ...page.options.flatMap((option, k) => optionRow(ctx, option, k)),
  ]), 10);
}

export const ui = {
  page,
  build(ctx) {
    return [
      label("intro", "Tap the field to open the list. Tap outside to close it.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      label("caption", "Biome", [0, 13], { color: COLOR.dimText, scale: 0.55 }),
      slotButton("trigger", ctx.slot(page.slots.trigger), [0, TOP], [W, H], {
        faces: bevelFaces("general", chevronDown),
        controls: [
          whenSlot("placeholder", ctx.slot(page.slots.selected), [W - 24, 9], [7, 5], "none", textBody("Choose a biome", [0, 0], { scale: 0.65, color: ORE.disabledText, layer: 1 })),
          slotLabel("value", ctx.slot(page.slots.valueText), [7, 5], [W - 24, 9], { scale: 0.65, color: COLOR.darkText }),
        ],
      }),
      whenSlot("open_frame", ctx.slot(page.slots.open), [W + 2, H + 2], [-1, TOP - 1], "open", frame([W + 2, H + 2], [0, 0], COLOR.white), 6),
      label("disabled_caption", "Disabled", [200, 13], { color: COLOR.dimText, scale: 0.55 }),
      {
        disabled: panel([W, H], [200, TOP], [
          {
            face: bevel("general", "disabled", ({ color, offset }) => [
              { text: textBody("Forest", [7, 5 + offset[1]], { scale: 0.65, color, layer: 6 }) },
              ...chevronDown({ color, offset }),
            ]),
          },
        ]),
      },
      list(ctx),
    ];
  },
};
