import { world } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const LAUNCHER = "bwiki:hud_quickstart_test";
const PREFIXED = "title @s title hudlabel_demo:Welcome";
const PLAIN = "title @s title Plain title";

// Using the item runs the same /title command a player can type in chat.
// Sneaking sends a title without the prefix, which vanilla shows as usual.
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== LAUNCHER) return;
  const command = source.isSneaking ? PLAIN : PREFIXED;
  source.runCommand(command);
  source.onScreenDisplay.setActionBar(`HUD Quickstart ${PACK_VERSION}: /${command}`);
});
