import { page } from "../../bp/scripts/pages/roundedbutton.js";
import { COLOR, slotButton, slotLabel, label } from "../lib.mjs";
import { ORE, KIND } from "../ore.mjs";
import { text, face, faces, rounded } from "./_batch_a.mjs";

const SIZE = {
  Small: { size: [48, 12], radius: 6, scale: 0.6 },
  Medium: { size: [64, 16], radius: 8, scale: 0.7 },
  Large: { size: [80, 20], radius: 10, scale: 0.8 },
};

const TONE = {
  default: { container: ORE.outline, face: KIND.general.face, edge: KIND.general.edge, shadow: KIND.general.shadow, text: KIND.general.text },
  hover: { container: ORE.outline, face: KIND.general.hover, edge: KIND.general.hoverEdge, shadow: KIND.general.shadow, text: KIND.general.text },
  pressed: { container: ORE.outline, face: KIND.general.pressed, edge: KIND.general.pressedEdge, text: KIND.general.text },
  disabled: { container: ORE.disabledContainer, face: ORE.disabledFace, edge: ORE.disabledFace, shadow: ORE.disabledShadow, text: ORE.disabledText },
};

function body(variant, state) {
  const { size, radius, scale } = SIZE[variant];
  const tone = TONE[state];
  const [w, h] = size;
  const drop = state === "pressed" ? 3 : 0;
  const shadow = tone.shadow ? 2 : 0;
  const inner = h - 2 - drop;
  const colorAt = (y) => (y >= inner - shadow ? tone.shadow : y === inner - shadow - 1 ? tone.edge : tone.face);
  return face([
    ...rounded("edge", [w, h - drop], radius, [0, drop], () => tone.container, 1),
    ...rounded("fill", [w - 2, inner], radius - 1, [1, 1 + drop], colorAt, 2),
    { text: text(variant, tone.text, { scale, offset: [0, state === "pressed" ? 2 : -1], layer: 4 }) },
  ]);
}

export const ui = {
  page,
  build(ctx) {
    let x = 0;
    const row = page.sizes.map((variant, k) => {
      const { size } = SIZE[variant];
      const control = slotButton(`press${k}`, ctx.slot(page.slots.press + k), [x, 16 + (20 - size[1]) / 2], size, {
        faces: faces(body(variant, "default"), body(variant, "hover"), body(variant, "pressed")),
      });
      x += size[0] + 8;
      return control;
    });
    const disabled = SIZE.Medium.size;
    return [
      label("intro", "Small, medium and large. Corners are stepped rectangles.", [0, 0], { color: COLOR.dimText, scale: 0.55 }),
      ...row,
      slotLabel("last", ctx.slot(page.slots.last), [0, 44], [200, 9], { color: COLOR.text }),
      label("disabled_caption", "Disabled", [0, 62], { color: COLOR.dimText, scale: 0.55 }),
      { disabled: { ...body("Medium", "disabled"), size: disabled, offset: [40, 58], anchor_from: "top_left", anchor_to: "top_left", layer: 3 } },
    ];
  },
};
