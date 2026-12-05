import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NS, TITLE, SLOT, PAGE_BASE, PICKER_BASE, rect, slotLabel, slotButton, whenSlot, pageContext } from "./lib.mjs";
import { ORE, divider, navRow, slotHeading, centeredIcon } from "./ore.mjs";
import { UI_PAGES } from "./pages/index.mjs";
import { PAGES } from "../bp/scripts/pages/index.js";

const WINDOW = [410, 214];
const CONTENT = [394, 168];
const CONTENT_AT = [8, 28];
const BAR = { face: [1, 1], height: 19, shadow: 2, button: 21 };
const BODY = { at: [1, 23], size: [408, 173] };
const PICKER_GROUPS = [
  { title: "Inputs", keys: ["toggle", "checkbox", "button", "roundedbutton", "radiogroup", "segment", "stepper", "rating", "chips"] },
  { title: "Navigation", keys: ["tabs", "accordion", "dropdown", "pagination", "breadcrumb", "steps", "scroll", "carousel"] },
  { title: "Feedback and display", keys: ["modal", "toast", "tooltip", "progressbar", "progresscircle", "spinner", "badge", "textblock"] },
];
const PICKER_COLUMN = { width: 128, gap: 5, row: 14, top: 15 };

const uiDir = join(dirname(fileURLToPath(import.meta.url)), "..", "rp", "ui");

function buttonSlots(node, found = new Set()) {
  if (Array.isArray(node)) node.forEach((n) => buttonSlots(n, found));
  else if (node && typeof node === "object") {
    if (node.type === "button" && typeof node.collection_index === "number" && node.button_mappings?.some((m) => m.to_button_id === "button.container_auto_place")) found.add(node.collection_index);
    Object.values(node).forEach((v) => buttonSlots(v, found));
  }
  return found;
}

const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

const bottomLeft = { anchor_from: "bottom_left", anchor_to: "bottom_left" };
const general = { face: [208 / 255, 209 / 255, 213 / 255], hover: [177 / 255, 178 / 255, 182 / 255] };

function barFace(state, iconName) {
  const pressed = state === "pressed";
  const face = state === "default" ? general.face : general.hover;
  return {
    type: "panel", size: ["100%", "100%"],
    controls: [
      { face: rect(face, ["100%", "100% - 2px"], [0, pressed ? 2 : 0], { layer: 1 }) },
      ...(pressed ? [] : [{ shadow: rect(general.hover, ["100%", 2], [0, 0], { layer: 1, ...bottomLeft }) }]),
      { icon: centeredIcon(iconName, ORE.textDark, { layer: 2, offset: [0, pressed ? 1 : -1] }) },
    ],
  };
}

const barFaces = (iconName) => ["default", "hover", "pressed"].map((state) => ({ [state]: barFace(state, iconName) }));

function barButton(name, slot, x, iconName) {
  return slotButton(name, slot, [x, BAR.face[1]], [BAR.button, BAR.height + BAR.shadow], { faces: barFaces(iconName) });
}

function closeButton(x) {
  return {
    close: {
      type: "button", size: [BAR.button, BAR.height + BAR.shadow], offset: [x, BAR.face[1]], anchor_from: "top_left", anchor_to: "top_left", layer: 4,
      default_control: "default", hover_control: "hover", pressed_control: "pressed",
      sound_name: "random.click", sound_volume: 1.0, sound_pitch: 1.0,
      button_mappings: [
        { from_button_id: "button.menu_select", to_button_id: "button.menu_exit", mapping_type: "pressed" },
        { from_button_id: "button.menu_ok", to_button_id: "button.menu_exit", mapping_type: "focused" },
      ],
      controls: barFaces("close"),
    },
  };
}

const separator = (name, x) => ({ [name]: rect(ORE.outline, [1, BAR.height + BAR.shadow], [x, BAR.face[1]], { layer: 3 }) });

function navFaces(title) {
  const text = { type: "label", localize: false, text: title, color: ORE.text, offset: [6, 3], anchor_from: "top_left", anchor_to: "top_left", font_scale_factor: 0.65, layer: 3 };
  return ["default", "hover", "pressed"].map((state) => ({ [state]: navRow(state, { controls: [...navRow(state).controls, { text }] }) }));
}

const targetsVisible = (binding) => binding.target_property_name === "#visible" || binding.binding_name_override === "#visible";

function evaluateOnlyWhenVisible(node) {
  if (Array.isArray(node)) node.forEach(evaluateOnlyWhenVisible);
  else if (node && typeof node === "object") {
    if (Array.isArray(node.bindings) && !node.bindings.some(targetsVisible)) {
      node.bindings = node.bindings.map((binding) => (binding.binding_condition === "always" ? { ...binding, binding_condition: "visible" } : binding));
    }
    Object.values(node).forEach(evaluateOnlyWhenVisible);
  }
}

const defs = {};
const pageGates = [];
UI_PAGES.forEach((uiPage, index) => {
  const spec = PAGES[index];
  if (spec !== uiPage.page) throw new Error(`page order differs at ${index}: ${spec.key} vs ${uiPage.page.key}`);
  const ctx = pageContext(spec.key);
  const controls = uiPage.build(ctx);
  const body = { type: "panel", size: CONTENT, controls };
  const used = buttonSlots(body);
  const declared = new Set(spec.buttons.map((n) => PAGE_BASE + n));
  if (!sameSet(used, declared)) throw new Error(`${spec.key}: UI buttons ${[...used]} differ from script buttons ${[...declared]}`);
  evaluateOnlyWhenVisible(body);
  evaluateOnlyWhenVisible(ctx.defs);
  Object.assign(defs, ctx.defs);
  pageGates.push(whenSlot(`page_${spec.key}`, SLOT.pageKey, CONTENT, CONTENT_AT, spec.key, body, 3));
});

function pickerColumn(group, column) {
  const x = PICKER_COLUMN.gap + 2 + column * (PICKER_COLUMN.width + PICKER_COLUMN.gap);
  const header = { type: "label", localize: false, text: group.title, color: ORE.textSecondary, offset: [x + 6, 4], anchor_from: "top_left", anchor_to: "top_left", font_scale_factor: 0.6, layer: 3 };
  return [
    { [`group${column}`]: header },
    { [`group${column}_divider`]: divider(PICKER_COLUMN.width, [x, 12], { layer: 3 }) },
    ...group.keys.flatMap((key, row) => {
      const k = PAGES.findIndex((spec) => spec.key === key);
      if (k < 0) throw new Error(`picker group ${group.title} names unknown page ${key}`);
      const at = [x, PICKER_COLUMN.top + row * PICKER_COLUMN.row];
      const size = [PICKER_COLUMN.width, PICKER_COLUMN.row];
      return [
        whenSlot(`current_${key}`, SLOT.pageKey, size, at, key, navRow("selected"), 2),
        slotButton(`pick_${key}`, PICKER_BASE + k, at, size, { faces: navFaces(PAGES[k].title) }),
      ];
    }),
  ];
}

function picker() {
  const listed = PICKER_GROUPS.flatMap((group) => group.keys);
  if (listed.length !== PAGES.length || new Set(listed).size !== PAGES.length) throw new Error("picker groups must list every page once");
  return whenSlot("picker", SLOT.pickerState, BODY.size, BODY.at, "open", {
    type: "panel", size: BODY.size,
    controls: [
      { back: rect(ORE.surface, BODY.size, [0, 0], { layer: 1 }) },
      ...PICKER_GROUPS.flatMap(pickerColumn),
    ],
  }, 40);
}

function titleBar() {
  const step = BAR.button + 1;
  const close = WINDOW[0] - 1 - BAR.button;
  const next = close - step;
  const prev = next - step;
  const titleAt = 1 + step;
  return [
    { bar: rect(general.face, [WINDOW[0] - 2, BAR.height], BAR.face, { layer: 2 }) },
    { bar_shadow: rect(general.hover, [WINDOW[0] - 2, BAR.shadow], [1, 1 + BAR.height], { layer: 2 }) },
    barButton("pick", SLOT.picker, 1, "menu"),
    separator("pick_edge", titleAt - 1),
    slotHeading("page_title", SLOT.pageTitle, [titleAt, 6], [prev - 1 - titleAt, 10], { color: ORE.textDark, align: "center" }),
    separator("prev_edge", prev - 1),
    barButton("prev", SLOT.prev, prev, "chevronLeft"),
    separator("next_edge", next - 1),
    barButton("next", SLOT.next, next, "chevronRight"),
    separator("close_edge", close - 1),
    closeButton(close),
  ];
}

function window() {
  return {
    type: "panel", size: WINDOW, layer: 2,
    controls: [
      { outline: rect(ORE.outline, WINDOW, [0, 0], { layer: 1 }) },
      { body: rect(ORE.surface, BODY.size, BODY.at, { layer: 1 }) },
      { status_back: rect(ORE.surface, [WINDOW[0] - 2, WINDOW[1] - 1 - (BODY.at[1] + BODY.size[1])], [1, BODY.at[1] + BODY.size[1]], { layer: 1 }) },
      ...titleBar(),
      { status_divider: divider(WINDOW[0] - 2, [1, BODY.at[1] + BODY.size[1]], { layer: 2 }) },
      ...pageGates,
      picker(),
      slotLabel("status", SLOT.status, [8, WINDOW[1] - 13], [300, 9], { scale: 0.55, color: ORE.textInput }),
      slotLabel("footer", SLOT.footer, [WINDOW[0] - 108, WINDOW[1] - 13], [100, 9], { scale: 0.55, color: ORE.textInput, align: "right" }),
    ],
  };
}

function overlay() {
  return {
    type: "panel", size: ["100%", "100%"], layer: 1, $bwiki_title: "$container_title",
    controls: [
      {
        host: {
          type: "panel", size: ["100%", "100%"], ignored: `(not ($bwiki_title = '${TITLE}'))`,
          controls: [
            { entity_ui_hide_vanilla: { type: "panel", size: [0, 0], property_bag: { "#entity_ui_vanilla_visible": false } } },
            {
              cover: {
                type: "input_panel", modal: true, size: ["100%", "100%"], layer: 1,
                controls: [
                  { sync_grid: { type: "grid", size: [162, 54], grid_rescaling_type: "horizontal", maximum_grid_items: 27, collection_name: "container_items", grid_item_template: `${NS}.empty_cell` } },
                  { [`window@${NS}.window`]: {} },
                ],
              },
            },
          ],
        },
      },
    ],
  };
}

const ui = {
  namespace: NS,
  empty_cell: { type: "panel", size: [18, 18] },
  ...defs,
  window: window(),
  overlay: overlay(),
};

writeFileSync(join(uiDir, `${NS}.json`), JSON.stringify(ui) + "\n");
console.log(`wrote ${NS}.json with ${PAGES.length} pages`);
