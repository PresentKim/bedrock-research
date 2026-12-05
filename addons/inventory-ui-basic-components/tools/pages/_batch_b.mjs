import { COLOR, rgb, rect, topLeft, slotButton } from "../lib.mjs";
import { ORE, bevel, bevelFaces, bevelLabel } from "../ore.mjs";

export const TONE = {
  black: [0, 0, 0],
  hoverLight: rgb(177, 178, 182),
  topEdge: rgb(227, 227, 229),
  hoverDark: rgb(72, 73, 74),
  primaryHover: rgb(39, 91, 26),
  danger: rgb(201, 54, 54),
  dangerHover: rgb(192, 45, 45),
};

export const FULL = ["100%", "100%"];

export const panel = (size, offset, controls = [], extra = {}) => ({ type: "panel", size, offset, ...topLeft, controls, ...extra });

export const textBody = (value, offset, { scale = 0.6, color = COLOR.text, layer = 3, size } = {}) => ({
  type: "label", localize: false, text: value, color, ...topLeft, offset, font_scale_factor: scale, layer, ...(size ? { size } : {}),
});

export const centerText = (value, color, scale = 0.7, offset = [0, -1]) => ({
  text: { type: "label", localize: false, text: value, color, offset, layer: 5, font_scale_factor: scale },
});

export function box(size, offset, fill, border, extra = {}) {
  return panel(size, offset, [
    { edge: rect(border, FULL, [0, 0], { layer: 1 }) },
    { fill: rect(fill, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 2 }) },
  ], extra);
}

export function frame(size, offset, color, extra = {}) {
  const bottom = { anchor_from: "bottom_left", anchor_to: "bottom_left" };
  const right = { anchor_from: "top_right", anchor_to: "top_right" };
  return panel(size, offset, [
    { top: rect(color, ["100%", 1], [0, 0], { layer: 1 }) },
    { bottom: rect(color, ["100%", 1], [0, 0], { layer: 1, ...bottom }) },
    { left: rect(color, [1, "100%"], [0, 0], { layer: 1 }) },
    { right: rect(color, [1, "100%"], [0, 0], { layer: 1, ...right }) },
  ], extra);
}

export const darkFaces = (border, hover) => [
  { default: box(FULL, [0, 0], COLOR.outline, border) },
  { hover: box(FULL, [0, 0], COLOR.outline, hover) },
  { pressed: box(FULL, [0, 0], COLOR.outline, border) },
];

export function chevron(dir, offset, color = COLOR.white, layer = 3) {
  const points = [];
  for (let i = 0; i < 4; i++) {
    if (dir === "down") points.push([i, i], [6 - i, i]);
    if (dir === "up") points.push([i, 3 - i], [6 - i, 3 - i]);
    if (dir === "right") points.push([i, i], [i, 6 - i]);
    if (dir === "left") points.push([3 - i, i], [3 - i, 6 - i]);
  }
  const size = dir === "down" || dir === "up" ? [7, 4] : [4, 7];
  return panel(size, offset, points.map((at, n) => ({ [`p${n}`]: rect(color, [1, 1], at) })), { layer });
}

const VARIANT = { secondary: "general", primary: "colored", danger: "destructive" };

export function button(name, slot, offset, size, content, variant = "secondary", extra = {}) {
  const inner = typeof content === "string"
    ? bevelLabel(content)
    : ({ offset: at }) => [{ content: { type: "panel", size: FULL, offset: at, layer: 5, controls: [content] } }];
  return slotButton(name, slot, offset, size, { faces: bevelFaces(VARIANT[variant], inner), ...extra });
}

export function disabledButton(name, offset, size, text) {
  return { [name]: panel(size, offset, [{ body: bevel("general", "disabled", bevelLabel(text)) }], { layer: 4 }) };
}

export function lightWindow(size, offset, controls, extra = {}) {
  const [w, h] = size;
  return panel(size, offset, [
    { ring: rect(ORE.outline, [w + 2, h + 2], [-1, -1], { layer: 1 }) },
    { body: rect(ORE.popupBody, size, [0, 0], { layer: 2 }) },
    { shine: rect(COLOR.white, [w - 1, 1], [0, 0], { layer: 3, alpha: 0.2 }) },
    { edge: rect(ORE.popupHeaderEdge, [w, 1], [0, h - 1], { layer: 3 }) },
    { content: panel(size, [0, 0], controls, { layer: 5 }) },
  ], extra);
}

export function bubble(size, offset, text, extra = {}) {
  return panel(size, offset, [
    { ring: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
    { fill: rect(ORE.tooltip, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 2 }) },
    { text: textBody(text, [5, 4], { scale: 0.65, color: COLOR.white, layer: 4 }) },
  ], extra);
}
