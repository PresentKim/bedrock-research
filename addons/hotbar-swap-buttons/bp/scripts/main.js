import { world, system, ItemStack } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const LAUNCHER = "bwiki:hotbar_swap_buttons";
const BOX = "bwiki:hotbar_swap_buttons_box";
const BOX_TAG = "bwiki_hotbar_swap_buttons_box";
const TITLE = "Hotbar Swap Buttons";
const SWAP_MARK = "Swap button";
const DROP_MARK = "Drop button";
const SWAP_SLOT = 0;
const DROP_SLOT = 1;

const sessions = new Map();

const inventory = (entity) => entity.getComponent("inventory")?.container;
const say = (player, text) => player.sendMessage(`[HSB ${PACK_VERSION}] ${text}`);

function marked(typeId, mark, line) {
  const item = new ItemStack(typeId, 1);
  item.nameTag = `${mark}: ${line}`;
  return item;
}

const isMark = (item, mark) => item?.nameTag?.startsWith(`${mark}: `) ?? false;

function spotInFront(player) {
  const view = player.getViewDirection();
  const loc = player.location;
  return { x: loc.x + view.x * 2, y: loc.y + 0.2, z: loc.z + view.z * 2 };
}

function startSession(player) {
  stopSession(player);
  const box = player.dimension.spawnEntity(BOX, spotInFront(player));
  box.addTag(BOX_TAG);
  box.nameTag = TITLE;
  const storage = inventory(box);
  storage.setItem(SWAP_SLOT, marked("minecraft:paper", SWAP_MARK, "not pressed"));
  storage.setItem(DROP_SLOT, marked("minecraft:stick", DROP_MARK, "not pressed"));
  sessions.set(player.id, { box, swaps: 0, drops: 0 });
  say(player, "Box spawned in front of you. Use it to open the screen.");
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
    container.setItem(i, marked(i < 9 ? "minecraft:oak_planks" : "minecraft:dirt", "Fill", `slot ${i}`));
    filled += 1;
  }
  say(player, `Filled ${filled} empty slots. Inventory has ${container.emptySlotsCount} empty slots.`);
}

function watchSwap(player, session) {
  const storage = inventory(session.box);
  if (isMark(storage.getItem(SWAP_SLOT), SWAP_MARK)) return;
  const bag = inventory(player);
  for (let k = 0; k < 9; k++) {
    const item = bag.getItem(k);
    if (!isMark(item, SWAP_MARK)) continue;
    const other = storage.getItem(SWAP_SLOT);
    session.swaps += 1;
    bag.setItem(k, other);
    storage.setItem(SWAP_SLOT, marked("minecraft:paper", SWAP_MARK, `slot_${k + 1} pressed, total ${session.swaps}`));
    say(player, `button.slot_${k + 1}: hotbar slot ${k} got the button, ${other?.typeId ?? "nothing"} came into the box. Put back.`);
    return;
  }
  say(player, "Swap button left the box but is not in the hotbar.");
  storage.setItem(SWAP_SLOT, marked("minecraft:paper", SWAP_MARK, "lost and restored"));
}

function watchDrop(player, session) {
  const storage = inventory(session.box);
  if (isMark(storage.getItem(DROP_SLOT), DROP_MARK)) return;
  for (const entity of player.dimension.getEntities({ type: "minecraft:item", location: session.box.location, maxDistance: 6 })) {
    const stack = entity.getComponent("item")?.itemStack;
    if (isMark(stack, DROP_MARK)) entity.remove();
  }
  session.drops += 1;
  storage.setItem(DROP_SLOT, marked("minecraft:stick", DROP_MARK, `pressed, total ${session.drops}`));
  say(player, `button.drop_one: press ${session.drops}.`);
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const session = sessions.get(player.id);
    if (!session) continue;
    if (!session.box.isValid) {
      sessions.delete(player.id);
      continue;
    }
    watchSwap(player, session);
    watchDrop(player, session);
  }
}, 1);

world.afterEvents.playerInventoryItemChange.subscribe((event) => {
  if (!isMark(event.itemStack, SWAP_MARK) || event.slot > 8) return;
  say(event.player, `playerInventoryItemChange: button item in slot ${event.slot}.`);
});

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
  if (event.id === "bwiki:hotbar_swap_buttons") system.run(() => startSession(player));
  if (event.id === "bwiki:hotbar_swap_buttons_fill") system.run(() => fillInventory(player));
});
