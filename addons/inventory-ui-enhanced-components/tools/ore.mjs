import { rect, topLeft, slotLabel } from "./lib.mjs";

const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);

export const ORE = {
  outline: hex("#1E1E1F"),
  surface: hex("#313233"),
  card: hex("#48494A"),
  cardOutline: hex("#6D6D6E"),
  cardHover: hex("#2F2F2F"),
  cardHoverOutline: hex("#3F3F3F"),
  popupHeader: hex("#585959"),
  popupHeaderEdge: hex("#636562"),
  popupBody: hex("#373A39"),
  well: hex("#313233"),
  wellInset: hex("#242425"),
  navSelectedTop: hex("#2B2C2C"),
  navSelectedBottom: hex("#5A5B5C"),
  dividerDark: hex("#1D1E1F"),
  dividerLight: hex("#454647"),
  offFace: hex("#8C8D90"),
  offEdge: hex("#A3A4A6"),
  disabledContainer: hex("#58585A"),
  disabledFace: hex("#B1B2B6"),
  disabledShadow: hex("#8C8D91"),
  disabledText: hex("#595A5C"),
  tooltip: hex("#2E6BE5"),
  white: [1, 1, 1],
  black: [0, 0, 0],
  text: [1, 1, 1],
  textSecondary: hex("#D0D1D4"),
  textInput: hex("#B1B2B5"),
  textDark: hex("#1E1E20"),
  highlight: hex("#D9AF4E"),
  vibrant: { blue: hex("#2E6BE5"), turquoise: hex("#2CCEA6"), green: hex("#387E24"), red: hex("#CE2727"), pink: hex("#C42B9B"), yellow: hex("#CCB312"), orange: hex("#BD6429"), purple: hex("#4D26BD") },
  pastel: { blue: hex("#89AFFF"), green: hex("#9DDF77"), red: hex("#FF8A8A"), purple: hex("#AD99E7"), yellow: hex("#FFEC72"), orange: hex("#FFB98A"), pink: hex("#FF8AE0"), turquoise: hex("#89FFE1") },
};

export const KIND = {
  general: { face: hex("#D0D1D5"), edge: hex("#E3E3E5"), shadow: hex("#59595B"), text: hex("#1E1E20"), hover: hex("#B1B2B6"), hoverEdge: hex("#E3E3E5"), pressed: hex("#B1B2B6"), pressedEdge: hex("#E3E3E5"), shine: 0.2, hoverShine: 0.2 },
  colored: { face: hex("#387E24"), edge: hex("#50913D"), shadow: hex("#1D4D13"), text: [1, 1, 1], hover: hex("#275B1A"), hoverEdge: hex("#6B935F"), pressed: hex("#1C4A12"), pressedEdge: hex("#6B935F"), shine: 0.2, hoverShine: 0.4 },
  destructive: { face: hex("#C93636"), edge: hex("#D04A4B"), shadow: hex("#AD1D1D"), text: [1, 1, 1], hover: hex("#C02D2D"), hoverEdge: hex("#D98180"), pressed: hex("#AD1D1D"), pressedEdge: hex("#D98180"), shine: 0.2, hoverShine: 0.4 },
  warning: { face: hex("#E1B922"), edge: hex("#E7C85B"), shadow: hex("#B87919"), text: hex("#1E1E20"), hover: hex("#C09A0D"), hoverEdge: hex("#E7C85B"), pressed: hex("#C09A0D"), pressedEdge: hex("#E7C85B"), shine: 0.2, hoverShine: 0.2 },
  off: { face: hex("#8C8D90"), edge: hex("#A3A4A6"), shadow: hex("#59595B"), text: [1, 1, 1], hover: hex("#7A7B7E"), hoverEdge: hex("#A3A4A6"), pressed: hex("#7A7B7E"), pressedEdge: hex("#A3A4A6"), shine: 0.2, hoverShine: 0.2 },
};

export const FULL = ["100%", "100%"];
const bottomLeft = { anchor_from: "bottom_left", anchor_to: "bottom_left" };
const bottomRight = { anchor_from: "bottom_right", anchor_to: "bottom_right" };
const topRight = { anchor_from: "top_right", anchor_to: "top_right" };

const panelOf = (controls, extra = {}) => ({ type: "panel", size: FULL, controls, ...extra });

function raisedParts(tone, face, edge, shine) {
  return [
    { container: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
    { face: rect(face, ["100% - 2px", "100% - 4px"], [1, 1], { layer: 2 }) },
    { shadow: rect(tone.shadow, ["100% - 2px", 2], [1, -1], { layer: 2, ...bottomLeft }) },
    { shine_top: rect(ORE.white, ["100% - 3px", 1], [1, 1], { layer: 3, alpha: shine }) },
    { shine_left: rect(ORE.white, [1, "100% - 6px"], [1, 2], { layer: 3, alpha: shine }) },
    { edge_right: rect(edge, [1, "100% - 4px"], [-1, 1], { layer: 3, ...topRight }) },
    { edge_bottom: rect(edge, ["100% - 3px", 1], [1, -3], { layer: 3, ...bottomLeft }) },
  ];
}

function pressedParts(tone) {
  return [
    { container: rect(ORE.outline, ["100%", "100% - 3px"], [0, 0], { layer: 1, ...bottomLeft }) },
    { face: rect(tone.pressed, ["100% - 2px", "100% - 5px"], [1, -1], { layer: 2, ...bottomLeft }) },
    { shine_top: rect(ORE.white, ["100% - 3px", 1], [1, 4], { layer: 3, alpha: tone.hoverShine }) },
    { shine_left: rect(ORE.white, [1, "100% - 7px"], [1, 5], { layer: 3, alpha: tone.hoverShine }) },
    { edge_right: rect(tone.pressedEdge, [1, "100% - 5px"], [-1, -1], { layer: 3, ...bottomRight }) },
    { edge_bottom: rect(tone.pressedEdge, ["100% - 3px", 1], [1, -1], { layer: 3, ...bottomLeft }) },
  ];
}

function disabledParts() {
  return [
    { container: rect(ORE.disabledContainer, FULL, [0, 0], { layer: 1 }) },
    { face: rect(ORE.disabledFace, ["100% - 2px", "100% - 4px"], [1, 1], { layer: 2 }) },
    { shadow: rect(ORE.disabledShadow, ["100% - 2px", 2], [1, -1], { layer: 2, ...bottomLeft }) },
  ];
}

export const contentOffset = (state) => (state === "pressed" ? [0, 2] : [0, -1]);

export function bevel(kind = "general", state = "default", content = () => [], extra = {}) {
  const tone = KIND[kind];
  const parts = state === "pressed" ? pressedParts(tone)
    : state === "hover" ? raisedParts(tone, tone.hover, tone.hoverEdge, tone.hoverShine)
    : state === "disabled" ? disabledParts()
    : raisedParts(tone, tone.face, tone.edge, tone.shine);
  const textColor = state === "disabled" ? ORE.disabledText : tone.text;
  return panelOf([...parts, ...content({ state, color: textColor, offset: contentOffset(state) })], extra);
}

export function bevelFaces(kind = "general", content = () => []) {
  return [
    { default: bevel(kind, "default", content) },
    { hover: bevel(kind, "hover", content) },
    { pressed: bevel(kind, "pressed", content) },
  ];
}

export function bevelLabel(text, { scale = 0.7, layer = 6 } = {}) {
  return ({ color, offset }) => [{ label: { type: "label", localize: false, text, color, offset, font_scale_factor: scale, layer, anchor_from: "center", anchor_to: "center" } }];
}

export function card(state = "default", extra = {}) {
  const look = {
    default: { fill: ORE.card, outline: ORE.cardOutline, edge: 0.5 },
    hover: { fill: ORE.cardHover, outline: ORE.cardHoverOutline, edge: 0.4 },
    selected: { fill: ORE.cardOutline, outline: ORE.textInput, edge: 0.2 },
  }[state];
  return panelOf([
    { container: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
    { outline: rect(look.outline, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 2 }) },
    { fill: rect(look.fill, ["100% - 4px", "100% - 4px"], [2, 2], { layer: 3 }) },
    { edge_right: rect(ORE.black, [1, "100% - 2px"], [-1, 1], { layer: 4, alpha: look.edge, ...topRight }) },
    { edge_bottom: rect(ORE.black, ["100% - 3px", 1], [1, -1], { layer: 4, alpha: look.edge, ...bottomLeft }) },
  ], extra);
}

export function well(extra = {}) {
  return panelOf([
    { container: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
    { body: rect(ORE.well, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 2 }) },
    { inset: rect(ORE.wellInset, ["100% - 2px", 2], [1, 1], { layer: 3 }) },
  ], extra);
}

export function navRow(state = "default", extra = {}) {
  if (state === "selected") {
    return panelOf([
      { fill: rect(ORE.card, FULL, [0, 0], { layer: 1 }) },
      { top: rect(ORE.navSelectedTop, ["100%", 1], [0, 0], { layer: 2 }) },
      { bottom: rect(ORE.navSelectedBottom, ["100%", 1], [0, 0], { layer: 2, ...bottomLeft }) },
    ], extra);
  }
  if (state === "hover") return panelOf([{ fill: rect(ORE.white, FULL, [0, 0], { layer: 1, alpha: 0.1 }) }], extra);
  if (state === "pressed") return panelOf([{ fill: rect(ORE.card, FULL, [0, 0], { layer: 1 }) }], extra);
  return panelOf([], extra);
}

export function divider(width, offset, extra = {}) {
  return {
    type: "panel", size: [width, 2], offset, ...topLeft, ...extra,
    controls: [
      { dark: rect(ORE.dividerDark, ["100%", 1], [0, 0], { layer: 1 }) },
      { light: rect(ORE.dividerLight, ["100%", 1], [0, 1], { layer: 1 }) },
    ],
  };
}

export function heading(text, offset, { scale = 1, color = ORE.text, size, align = "left", layer = 3 } = {}) {
  return {
    type: "label", localize: false, text, color, font_type: "MinecraftTen", font_scale_factor: scale, offset, ...topLeft, layer,
    text_alignment: align, ...(size ? { size } : {}),
  };
}

export function slotHeading(name, slot, offset, size, { scale = 1, color = ORE.text, align = "left", layer = 3 } = {}) {
  const wrapped = slotLabel(name, slot, offset, size, { scale, color, align, layer });
  wrapped[name].controls[0].value.font_type = "MinecraftTen";
  return wrapped;
}

export function pixels(rows, color, { layer = 1, scale = 1 } = {}) {
  const runs = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== "#") { x++; continue; }
      let end = x;
      while (end < row.length && row[end] === "#") end++;
      runs.push([x, y, end - x]);
      x = end;
    }
  });
  return runs.map(([x, y, w], k) => ({ [`px${k}`]: rect(color, [w * scale, scale], [x * scale, y * scale], { layer }) }));
}

export const ICON = {
  chevronLeft: ["...#", "..#.", ".#..", "#...", ".#..", "..#.", "...#"],
  chevronRight: ["#...", ".#..", "..#.", "...#", "..#.", ".#..", "#..."],
  chevronDown: ["#.....#", ".#...#.", "..#.#..", "...#..."],
  chevronUp: ["...#...", "..#.#..", ".#...#.", "#.....#"],
  close: ["#.....#", ".#...#.", "..#.#..", "...#...", "..#.#..", ".#...#.", "#.....#"],
  check: [".......#", "......#.", "#....#..", ".#..#...", "..##....", "..#....."],
  menu: ["#######", ".......", ".......", "#######", ".......", ".......", "#######"],
  plus: ["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."],
  minus: ["#######"],
};

export function icon(name, offset, color = ORE.white, { layer = 6, scale = 1 } = {}) {
  const rows = ICON[name];
  return {
    type: "panel", size: [rows[0].length * scale, rows.length * scale], offset, ...topLeft, layer,
    controls: pixels(rows, color, { scale }),
  };
}

export function centeredIcon(name, color, { layer = 6, offset = [0, 0] } = {}) {
  const rows = ICON[name];
  return { type: "panel", size: [rows[0].length, rows.length], offset, anchor_from: "center", anchor_to: "center", layer, controls: pixels(rows, color) };
}
