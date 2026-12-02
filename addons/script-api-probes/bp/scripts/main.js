import * as mc from "@minecraft/server";

const { world, system, BlockPermutation, GameMode } = mc;
const PACK_VERSION = "v1.0.0";
const LAUNCHER = "bwiki:script_api_probes_test";

// Each probe checks one claim the wiki makes about @minecraft/server 2.11.0.
// `expect` is what the wiki says; the probe prints PASS when the game agrees.
const results = [];
const record = (id, claim, ok, detail) => results.push({ id, claim, ok, detail: String(detail ?? "") });

let commandRegistered = "not run";
system.beforeEvents.startup.subscribe((ev) => {
  try {
    ev.customCommandRegistry.registerCommand(
      { name: "bwiki:probe", description: "Script API Probes", permissionLevel: mc.CommandPermissionLevel.Any },
      () => ({ status: mc.CustomCommandStatus.Success, message: "bwiki:probe OK" })
    );
    commandRegistered = "ok";
  } catch (e) {
    commandRegistered = `error: ${e}`;
  }
});

function runProbes(player) {
  results.length = 0;

  // P1 commands.mdx: the permission enum is CommandPermissionLevel, not CustomCommandPermissionLevel.
  record("P1", "CommandPermissionLevel exists, CustomCommandPermissionLevel does not",
    typeof mc.CommandPermissionLevel === "object" && mc.CustomCommandPermissionLevel === undefined,
    `CommandPermissionLevel=${JSON.stringify(mc.CommandPermissionLevel)} CustomCommandPermissionLevel=${typeof mc.CustomCommandPermissionLevel}`);
  record("P2", "registerCommand with CommandPermissionLevel.Any works at startup", commandRegistered === "ok", commandRegistered);

  // P3 overview-and-modules.mdx: minecraft:planks no longer resolves, minecraft:oak_planks does.
  let planks, oak;
  try { BlockPermutation.resolve("minecraft:planks"); planks = "resolved"; } catch (e) { planks = `threw: ${e}`; }
  try { oak = BlockPermutation.resolve("minecraft:oak_planks").type.id; } catch (e) { oak = `threw: ${e}`; }
  record("P3", "resolve('minecraft:planks') throws, 'minecraft:oak_planks' resolves", planks.startsWith("threw") && oak === "minecraft:oak_planks", `planks: ${planks} | oak: ${oak}`);

  // P4 versions-and-beta.mdx: runCommandAsync is gone in 2.x, runCommand and system.runJob exist.
  const dim = player.dimension;
  record("P4", "runCommandAsync is undefined; runCommand and system.runJob are functions",
    dim.runCommandAsync === undefined && typeof dim.runCommand === "function" && typeof system.runJob === "function",
    `runCommandAsync=${typeof dim.runCommandAsync} runCommand=${typeof dim.runCommand} runJob=${typeof system.runJob}`);

  // P5 content/entities: there is no playerAttack signal; entityHitEntity / entityHitBlock / explosion exist.
  const ae = world.afterEvents;
  record("P5", "afterEvents.playerAttack is undefined; entityHitEntity, entityHitBlock, explosion exist",
    ae.playerAttack === undefined && !!ae.entityHitEntity && !!ae.entityHitBlock && !!ae.explosion,
    `playerAttack=${typeof ae.playerAttack} entityHitEntity=${typeof ae.entityHitEntity} entityHitBlock=${typeof ae.entityHitBlock} explosion=${typeof ae.explosion}`);

  // P6 events.mdx: playerSwingStart is stable since 2.5.0.
  record("P6", "afterEvents.playerSwingStart exists", !!ae.playerSwingStart, typeof ae.playerSwingStart);

  // P7 dynamic-properties-and-storage.mdx: BlockDynamicPropertiesComponent is stable since 2.10.0.
  record("P7", "BlockDynamicPropertiesComponent is exported", typeof mc.BlockDynamicPropertiesComponent === "function",
    `${typeof mc.BlockDynamicPropertiesComponent} componentId=${mc.BlockDynamicPropertiesComponent?.componentId}`);

  // P8 GameMode values are PascalCase; setGameMode("creative") is not a valid value.
  const original = player.getGameMode();
  let lower, proper;
  try { player.setGameMode("creative"); lower = `accepted -> ${player.getGameMode()}`; } catch (e) { lower = `threw: ${e}`; }
  try { player.setGameMode(GameMode.Creative); proper = player.getGameMode(); } catch (e) { proper = `threw: ${e}`; }
  try { player.setGameMode(original); } catch {}
  record("P8", "GameMode.Creative works (value 'Creative'); lowercase 'creative' is rejected",
    GameMode.Creative === "Creative" && proper === GameMode.Creative && lower.startsWith("threw"),
    `GameMode=${JSON.stringify(GameMode)} | 'creative': ${lower} | GameMode.Creative: ${proper} | restored ${original}`);

  // P9 entities-and-components.mdx: setTitle options need all three durations.
  let partial;
  try { player.onScreenDisplay.setTitle("probe", { stayDuration: 20 }); partial = "accepted"; } catch (e) { partial = `threw: ${e}`; }
  try { player.onScreenDisplay.setTitle(" ", { stayDuration: 1, fadeInDuration: 0, fadeOutDuration: 0 }); } catch {}
  record("P9", "setTitle with only stayDuration throws", partial.startsWith("threw"), partial);

  // P10 isValid is a property in 2.x.
  record("P10", "player.isValid is a boolean property", typeof player.isValid === "boolean", typeof player.isValid);

  const pass = results.filter((r) => r.ok).length;
  player.sendMessage(`§eScript API Probes ${PACK_VERSION}: ${pass}/${results.length} PASS§r`);
  for (const r of results) player.sendMessage(`${r.ok ? "§aPASS" : "§cFAIL"}§r ${r.id} ${r.claim}`);
  // The full details go to the content log so they can be copied from the log file.
  console.warn(`[bwiki:script-api-probes ${PACK_VERSION}] ` + JSON.stringify(results));
  player.sendMessage("§7Details: content log (search for bwiki:script-api-probes). /bwiki:probe should answer 'bwiki:probe OK'.§r");
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== LAUNCHER) return;
  system.run(() => runProbes(source));
});
