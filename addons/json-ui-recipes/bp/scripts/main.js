import { system, world } from "@minecraft/server";
import { ActionFormData, uiManager } from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:json_ui_recipes_test";
const SCRIPT_EVENT = "bwiki:json_ui_recipes";
const CLOSE_TICKS = 1200; // recipe windows close by themselves after 60 seconds

// Recipe 5 encoder, copied from the page (BP/scripts/encode.js)
const enc = new TextEncoder();
function pad(str, bytes) {
  const n = bytes - enc.encode(str).length;
  return str + "$".repeat(Math.max(0, n));
}
function itemRecord(num, title) {
  return "ITEM|" + "N" + String(num).padStart(3, "0") + pad(title.replace(/[$|]/g, ""), 20);
}

// Recipe 6 bit tokens, copied from the page
function yTokens(y) {
  return [0, 1, 2].filter((i) => y & (1 << i)).map((i) => "~Y" + "abc"[i]).join("");
}

const openCount = new Map();

function closeLater(player) {
  const n = (openCount.get(player.id) ?? 0) + 1;
  openCount.set(player.id, n);
  system.runTimeout(() => {
    if (player.isValid && openCount.get(player.id) === n) uiManager.closeAllForms(player);
  }, CLOSE_TICKS);
}

function showForm(player, title, buttons, recipe) {
  const form = new ActionFormData().title(title).body(`recipe ${recipe}`);
  for (const b of buttons) form.button(b);
  closeLater(player);
  form
    .show(player)
    .then((r) => {
      if (r.canceled) player.sendMessage(`[recipe ${recipe}] canceled (reason: ${r.cancelationReason ?? "none"})`);
      else player.sendMessage(`[recipe ${recipe}] selection: ${r.selection}`);
    })
    .catch((e) => player.sendMessage(`[recipe ${recipe}] show failed: ${e}`));
}

function toast(player, key) {
  player.onScreenDisplay.setTitle("myhud:t:" + key);
}

const RECIPES = [
  { key: "1", label: "1. Minimal server form", open: (p) => showForm(p, "jr01:v1", ["a", "b"], 1) },
  { key: "2", label: "2. Press cell and value cell", open: (p) => showForm(p, "jr02:v1", ["메뉴 열기", "현재 점수 120"], 2) },
  { key: "3t", label: "3. Data source, flag t", open: (p) => showForm(p, "jr03:v1", ["a", "b", "c", "t"], 3) },
  { key: "3f", label: "3. Data source, flag f", open: (p) => showForm(p, "jr03:v1", ["a", "b", "c", "f"], 3) },
  { key: "4s", label: "4. Length gate, title jr04:v1:settings", open: (p) => showForm(p, "jr04:v1:settings", [], 4) },
  { key: "4o", label: "4. Length gate, title jr04:v1:other", open: (p) => showForm(p, "jr04:v1:other", [], 4) },
  {
    key: "5",
    label: "5. Fixed-width records",
    open: (p) =>
      showForm(p, "jr05:v1", [itemRecord(7, "제목"), itemRecord(12, "사과 열매"), "NOTE|N003" + pad("메모", 20), itemRecord(99, "No lang key")], 5),
  },
  { key: "6", label: "6. Bit spacers, y = 0, 5, 7", open: (p) => showForm(p, "jr06:v1", [0, 5, 7].map((y) => "제목" + yTokens(y)), 6) },
  { key: "7", label: "7. Radio toggle tabs", open: (p) => showForm(p, "jr07:v1", ["close"], 7) },
  { key: "8a", label: "8. HUD toast: welcome", open: (p) => toast(p, "welcome") },
  { key: "8b", label: "8. Plain title (vanilla)", open: (p) => p.onScreenDisplay.setTitle("plain title") },
  { key: "8c", label: "8. HUD toast: key without lang entry", open: (p) => toast(p, "missing") },
  { key: "9a", label: "9. One chat toast", open: () => world.sendMessage("myhud:c:업적 달성") },
  {
    key: "9b",
    label: "9. Three chat toasts and a plain message",
    open: () => {
      world.sendMessage("myhud:c:one");
      world.sendMessage("plain message");
      world.sendMessage("myhud:c:two");
      world.sendMessage("myhud:c:three");
    },
  },
  { key: "10", label: "10. Progress bars", open: (p) => showForm(p, "jr10:v1", ["N07", "N00", "N10", "N03"], 10) },
  { key: "11", label: "11. Icons", open: (p) => showForm(p, "jr11:v1", ["close"], 11) },
  { key: "12", label: "12. Hover content", open: (p) => showForm(p, "jr12:v1", ["close"], 12) },
];

function openMenu(player) {
  const form = new ActionFormData()
    .title("JSON UI Recipes")
    .body(`${PACK_VERSION}\nRecipe windows close by themselves after 60 seconds.`);
  for (const r of RECIPES) form.button(r.label);
  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;
    system.runTimeout(() => RECIPES[response.selection].open(player), 10);
  });
}

world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack.typeId === TEST_ITEM) openMenu(event.source);
});

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.sourceEntity?.typeId !== "minecraft:player") return;
  if (event.id !== SCRIPT_EVENT) return;
  const recipe = RECIPES.find((r) => r.key === event.message.trim());
  if (recipe) recipe.open(event.sourceEntity);
  else openMenu(event.sourceEntity);
});
