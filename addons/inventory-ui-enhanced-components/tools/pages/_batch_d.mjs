import { rect, slotWrap, slotText, view, slotButton, whenSlot, topLeft } from "../lib.mjs";
import { ORE, KIND, well, bevelFaces, bevelLabel } from "../ore.mjs";

export function rawText(name, slot, offset, size, { scale = 0.7, align = "left", alpha = 1, color = ORE.text, layer = 3 } = {}) {
  return slotWrap(name, size, offset, {
    value: {
      type: "label", localize: false, text: "#text", color, alpha, size, collection_index: slot, layer: 1,
      font_scale_factor: scale, text_alignment: align,
      bindings: [slotText, view("(#hover_text - '§o')", "#text")],
    },
  }, layer);
}

export function frame(color, size, layer = 2) {
  const [w, h] = size;
  return {
    type: "panel", size, layer,
    controls: [
      { top: rect(color, [w, 1], [0, 0], { layer: 1 }) },
      { bottom: rect(color, [w, 1], [0, h - 1], { layer: 1 }) },
      { left: rect(color, [1, h], [0, 0], { layer: 1 }) },
      { right: rect(color, [1, h], [w - 1, 0], { layer: 1 }) },
    ],
  };
}

export function focusRing(size) {
  return { type: "panel", size, controls: [{ ring: { ...frame(ORE.white, [size[0] + 2, size[1] + 2], 1), offset: [-1, -1], ...topLeft } }] };
}

export function box(name, size, offset, border, fill, layer = 1) {
  return {
    [name]: {
      type: "panel", size, offset, ...topLeft, layer,
      controls: [
        { border: rect(border, size, [0, 0], { layer: 1 }) },
        { fill: rect(fill, [size[0] - 2, size[1] - 2], [1, 1], { layer: 2 }) },
      ],
    },
  };
}

export function wellBox(name, size, offset, layer = 1) {
  return { [name]: well({ size, offset, ...topLeft, layer }) };
}

export const keyText = (text, { scale = 0.6, color = KIND.general.text, offset = [0, -1] } = {}) => ({
  type: "label", localize: false, text, color, offset, layer: 5, font_scale_factor: scale,
});

export function keyButton(name, slot, offset, size, text, { scale = 0.6, kind = "general", visible, extra = [] } = {}) {
  return slotButton(name, slot, offset, size, {
    faces: bevelFaces(kind, text === undefined ? () => [] : bevelLabel(text, { scale })),
    visible,
    controls: extra,
  });
}

export function gateOn(name, slot, size, value, child, layer = 5) {
  return whenSlot(name, slot, size, [0, 0], value, child, layer);
}
