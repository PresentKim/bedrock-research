import { world, system, ItemStack } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const LAUNCHER = "bwiki:menu_press_probes";
const BOX = "bwiki:menu_press_probes_box";
const BOX_TAG = "bwiki_menu_press_probes_box";
const TITLE = "Menu Press Probes";
const LOG_SLOT = 24;

const PROBES = [
  { slot: 0, code: "A1", item: "minecraft:paper" },
  { slot: 1, code: "A2", item: "minecraft:paper" },
  { slot: 2, code: "A3", item: "minecraft:paper" },
  { slot: 3, code: "A4", item: "minecraft:paper" },
  { slot: 4, code: "A5", item: "minecraft:paper" },
  { slot: 5, code: "A6", item: "minecraft:paper" },
  { slot: 6, code: "A7", item: "minecraft:paper" },
  { slot: 7, code: "A8", item: "minecraft:paper" },
  { slot: 8, code: "A9", item: "minecraft:paper" },
  { slot: 9, code: "A10", item: "minecraft:paper" },
  { slot: 10, code: "A11", item: "minecraft:paper" },
  { slot: 11, code: "A12", item: "minecraft:paper" },
  { slot: 12, code: "A13", item: "minecraft:paper" },
  { slot: 13, code: "Q1", item: "minecraft:paper" },
  { slot: 14, code: "Q2", item: "minecraft:paper", amount: 16 },
  { slot: 15, code: "C1", item: "minecraft:paper" },
  { slot: 16, code: "D1", item: "minecraft:stick", amount: 1, mode: "revert" },
  { slot: 17, code: "D2", item: "minecraft:stick", amount: 16, mode: "revert" },
  { slot: 18, code: "D3", item: "minecraft:stick", amount: 16, mode: "accept" },
  { slot: 19, code: "D4", item: "minecraft:stick", amount: 16, mode: "accept", plain: true },
  { slot: 20, code: "D5", item: "minecraft:stick", amount: 16, mode: "revert" },
  { slot: 21, code: "D6", item: "minecraft:stick", amount: 16, mode: "accept", lore: true },
  { slot: 22, code: "D7", item: "minecraft:stick", amount: 1, mode: "accept" },
  { slot: 23, code: "W", item: "minecraft:paper", fixed: "W untouched" },
];

const sessions = new Map();
const inventory = (entity) => entity.getComponent("inventory")?.container;
const say = (player, text) => player.sendMessage(`[MPP ${PACK_VERSION}] ${text}`);
const key = (item) => (item ? `${item.typeId}|${item.amount}|${item.nameTag ?? ""}` : "-");
const isProbe = (item, probe) => item?.typeId === probe.item && (probe.plain ? !item.nameTag : item.nameTag?.startsWith(`${probe.code} `) ?? false);

function probeItem(probe, count) {
  const item = new ItemStack(probe.item, probe.amount ?? 1);
  if (probe.plain) return item;
  item.nameTag = probe.fixed ?? (probe.mode ? `${probe.code} ${probe.mode}` : `${probe.code} ${count}`);
  if (probe.lore) item.setLore(["Lore line one", "Lore line two"]);
  return item;
}

function logItem(text) {
  const item = new ItemStack("minecraft:paper", 1);
  item.nameTag = text.slice(0, 60);
  return item;
}

function spotInFront(player) {
  const view = player.getViewDirection();
  const loc = player.location;
  return { x: loc.x + view.x * 2, y: loc.y + 0.2, z: loc.z + view.z * 2 };
}

function snapshot(container) {
  const out = [];
  for (let i = 0; i < container.size; i++) out.push(container.getItem(i));
  return out;
}

function fillBox(session) {
  const storage = inventory(session.box);
  for (const probe of PROBES) storage.setItem(probe.slot, probeItem(probe, session.counts[probe.code] ?? 0));
  storage.setItem(LOG_SLOT, logItem("L ready"));
  session.boxKeys = PROBES.map((probe) => key(storage.getItem(probe.slot)));
}

function startSession(player) {
  stopSession(player);
  const box = player.dimension.spawnEntity(BOX, spotInFront(player));
  box.addTag(BOX_TAG);
  box.nameTag = TITLE;
  const session = { box, counts: {}, bag: snapshot(inventory(player)) };
  sessions.set(player.id, session);
  fillBox(session);
  say(player, "Box spawned in front of you. Use it to open the probes.");
}

function stopSession(player) {
  const session = sessions.get(player.id);
  if (session?.box.isValid) session.box.remove();
  sessions.delete(player.id);
}

function fillInventory(player) {
  const container = inventory(player);
  let filled = 0;
  for (let i = 0; i < container.size; i++) {
    if (container.getItem(i)) continue;
    const item = new ItemStack(i < 9 ? "minecraft:oak_planks" : "minecraft:dirt", 1);
    item.nameTag = `Fill ${i}`;
    container.setItem(i, item);
    filled += 1;
  }
  const session = sessions.get(player.id);
  if (session) session.bag = snapshot(container);
  say(player, `Filled ${filled} slots. Empty slots now: ${container.emptySlotsCount}.`);
}

function makeRoom(player) {
  const container = inventory(player);
  for (let i = 9; i < 18; i++) container.setItem(i);
  const session = sessions.get(player.id);
  if (session) session.bag = snapshot(container);
  say(player, `Emptied inventory slots 9 to 17. Empty slots now: ${container.emptySlotsCount}.`);
}

function whereDidItGo(player, session, probe) {
  const bag = inventory(player);
  for (let i = 0; i < bag.size; i++) {
    if (key(bag.getItem(i)) !== key(session.bag[i]) && isProbe(bag.getItem(i), probe)) return { kind: i < 9 ? "hotbar" : "inventory", slot: i };
  }
  const cursor = player.getComponent("cursor_inventory");
  if (isProbe(cursor?.item, probe)) return { kind: "cursor" };
  const dropped = player.dimension.getEntities({ type: "minecraft:item", location: player.location, maxDistance: 8 });
  if (dropped.some((e) => e.getComponent("item")?.itemStack?.typeId === probe.item)) return { kind: "dropped" };
  return { kind: "unknown" };
}

function clearDrops(player) {
  for (const entity of player.dimension.getEntities({ type: "minecraft:item", location: player.location, maxDistance: 8 })) entity.remove();
}

function watch(player, session) {
  const storage = inventory(session.box);
  const bag = inventory(player);
  PROBES.forEach((probe, n) => {
    const now = storage.getItem(probe.slot);
    if (key(now) === session.boxKeys[n]) return;
    const where = whereDidItGo(player, session, probe);
    session.counts[probe.code] = (session.counts[probe.code] ?? 0) + 1;
    const amount = now?.amount ?? 0;
    const text = `${probe.code} ${where.kind}${where.slot !== undefined ? ` ${where.slot}` : ""} left ${amount} #${session.counts[probe.code]}`;
    say(player, text);
    storage.setItem(LOG_SLOT, logItem(`L ${text}`));
    if (where.slot !== undefined) bag.setItem(where.slot, session.bag[where.slot]);
    if (where.kind === "cursor") player.getComponent("cursor_inventory")?.clear();
    if (where.kind === "dropped") clearDrops(player);
    if (probe.mode === "accept") session.boxKeys[n] = key(now);
    else {
      storage.setItem(probe.slot, probeItem(probe, session.counts[probe.code]));
      session.boxKeys[n] = key(storage.getItem(probe.slot));
    }
  });
  session.bag = snapshot(bag);
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const session = sessions.get(player.id);
    if (!session) continue;
    if (!session.box.isValid) {
      sessions.delete(player.id);
      continue;
    }
    watch(player, session);
  }
}, 1);

world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack.typeId !== LAUNCHER) return;
  const player = event.source;
  system.run(() => (player.isSneaking ? fillInventory(player) : startSession(player)));
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  system.run(() => {
    for (const box of event.player.dimension.getEntities({ tags: [BOX_TAG] })) box.remove();
  });
});

system.afterEvents.scriptEventReceive.subscribe((event) => {
  const player = event.sourceEntity;
  if (player?.typeId !== "minecraft:player") return;
  const actions = {
    "bwiki:menu_press_probes": () => startSession(player),
    "bwiki:menu_press_probes_fill": () => fillInventory(player),
    "bwiki:menu_press_probes_room": () => makeRoom(player),
    "bwiki:menu_press_probes_reset": () => {
      const session = sessions.get(player.id);
      if (session) fillBox(session);
    },
  };
  const action = actions[event.id];
  if (action) system.run(action);
});
