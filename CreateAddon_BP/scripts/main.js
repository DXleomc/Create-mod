import { world, system } from "@minecraft/server";

const crankingPlayers = new Map();

// Start the cranking check interval
system.runInterval(() => {
    if (crankingPlayers.size === 0) {
        return;
    }

    for (const [playerId, crankingData] of crankingPlayers.entries()) {
        const player = world.getPlayer(playerId);
        if (!player) {
            crankingPlayers.delete(playerId);
            continue;
        }

        const block = player.getBlockFromViewDirection({ maxDistance: 5 })?.block;
        const item = player.getComponent("minecraft:equippable").getEquipment("Mainhand");

        let stopCranking = false;
        if (!block || block.location.x !== crankingData.blockLocation.x || block.location.y !== crankingData.blockLocation.y || block.location.z !== crankingData.blockLocation.z) {
            stopCranking = true;
        } else if (!item || item.typeId !== "create:hand_crank") {
            stopCranking = true;
        }

        if (stopCranking) {
            const shaftBlock = world.getDimension("overworld").getBlock(crankingData.blockLocation);
            if (shaftBlock && shaftBlock.typeId === "create:shaft") {
                const newPermutation = shaftBlock.permutation.withState("create:rotating", false);
                shaftBlock.setPermutation(newPermutation);
            }
            crankingPlayers.delete(playerId);
        }
    }
}, 1);

world.afterEvents.playerInteractWithBlock.subscribe(event => {
    const { player, block, itemStack } = event;

    if (itemStack?.typeId === "create:hand_crank" && block.typeId === "create:shaft") {
        if (!crankingPlayers.has(player.id)) {
            crankingPlayers.set(player.id, { blockLocation: block.location });
            const newPermutation = block.permutation.withState("create:rotating", true);
            block.setPermutation(newPermutation);
        }
    }
});

world.afterEvents.worldInitialize.subscribe(e => {
    world.sendMessage("Create Addon Loaded!");
});
