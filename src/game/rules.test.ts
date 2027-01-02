import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceQuestProgress,
  applyExpAndLevelUp,
  canMoveBoatTo,
  computeAttackDamage,
  computeMaxEnergy,
  computeMaxHp,
  createNewSave,
  doesAuraBuffAttack,
  findIslandAtPoint,
  generateFruitStock,
  getAuraDamageMult,
  getAuraDamageReduction,
  getAuraStage,
  getBoatCost,
  getExpToNext,
  getInstinctDodgeCost,
  getInstinctLevel,
  getInstinctMaxDodges,
  getInstinctVisionRadius,
  getIslandDimensions,
  getWaterDamagePerSec,
  isBladeImmune,
  isLogiaImmune,
  isPlayerInNpcSafeZone,
  NPC_SAFE_RADIUS_OTHER,
  NPC_SAFE_RADIUS_QUEST,
  parseSaveData,
  rollGachaFruit,
} from './rules';
import { ENEMY_TYPES, FRUITS, ISLANDS, QUESTS, WORLD_SIZE } from './data';

test('new player starts with NO devil fruit and default Combat melee', () => {
  const save = createNewSave('pirate');
  assert.equal(save.fruitId, null);
  assert.equal(save.meleeId, 'combat');
  assert.equal(save.level, 1);
  assert.equal(save.equippedSlot, 1);
});

test('all 17 Sea 1 islands/zones are enlarged and well-spaced inside 12800x12800 world with zero overlap', () => {
  assert.equal(WORLD_SIZE, 12800);
  assert.equal(ISLANDS.length, 17);
  for (const isl of ISLANDS) {
    const { rx, ry } = getIslandDimensions(isl);
    assert.ok(isl.x - rx > 0 && isl.x + rx < WORLD_SIZE, `${isl.id} x bounds`);
    assert.ok(isl.y - ry > 0 && isl.y + ry < WORLD_SIZE, `${isl.id} y bounds`);
    if (isl.subIsland) {
      const sx = isl.x + isl.subIsland.dx;
      const sy = isl.y + isl.subIsland.dy;
      assert.ok(sx + isl.subIsland.r < WORLD_SIZE && sy + isl.subIsland.r < WORLD_SIZE, `${isl.id} subIsland bounds`);
    }
  }
  // Ensure every pair of distinct islands has open ocean gap (no overlap!)
  for (let i = 0; i < ISLANDS.length; i++) {
    for (let j = i + 1; j < ISLANDS.length; j++) {
      const a = ISLANDS[i];
      const b = ISLANDS[j];
      const da = getIslandDimensions(a);
      const db = getIslandDimensions(b);
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      const separated = dx > da.rx + db.rx + 80 || dy > da.ry + db.ry + 80;
      assert.ok(separated, `${a.id} and ${b.id} are too close (${dx}, ${dy})`);
    }
  }
  const middle = ISLANDS.find((i) => i.id === 'middle_town')!;
  assert.equal(middle.x, WORLD_SIZE / 2);
  assert.equal(middle.y, WORLD_SIZE / 2);

  const mobIsland = ISLANDS.find((i) => i.id === 'mob_island')!;
  assert.equal(mobIsland.radius, 280);
  assert.ok(ISLANDS.every((i) => i.radius >= mobIsland.radius), 'mob_island should be smallest');
});

test('custom island shapes, Jungle wooden bridge, Sky tiers, and faction spawns work properly', () => {
  assert.equal(createNewSave('pirate').respawnIslandId, 'starter');
  assert.equal(createNewSave('marine').respawnIslandId, 'marine_starter');

  const jungle = ISLANDS.find((i) => i.id === 'jungle')!;
  const jDim = getIslandDimensions(jungle);
  const bridgeX = jungle.x + jDim.rx + 25;
  const bridgeY = jungle.y + (jungle.subIsland?.dy ?? 0);
  assert.equal(findIslandAtPoint(bridgeX, bridgeY)?.id, 'jungle', 'Jungle bridge must be walkable');
  assert.equal(
    findIslandAtPoint(jungle.x + jungle.subIsland!.dx, jungle.y + jungle.subIsland!.dy)?.id,
    'jungle',
    'Jungle east sub-island must belong to jungle',
  );

  const prison = ISLANDS.find((i) => i.id === 'prison')!;
  const pDim = getIslandDimensions(prison);
  assert.equal(
    findIslandAtPoint(prison.x + pDim.rx - 20, prison.y + pDim.ry - 20)?.id,
    'prison',
    'Prison rectangular corners must be walkable land',
  );

  for (const skyId of ['lower_sky', 'mid_sky', 'upper_sky']) {
    const sky = ISLANDS.find((i) => i.id === skyId)!;
    assert.equal(findIslandAtPoint(sky.x, sky.y)?.id, skyId);
  }
});

test('marines get cheaper boats than pirates', () => {
  assert.ok(getBoatCost('marine') < getBoatCost('pirate'));
});

test('Logia immunity activates only for elemental fruits with level advantage >= 5 against non-boss', () => {
  assert.equal(
    isLogiaImmune({ playerFruitId: 'flame', playerLevel: 10, enemyLevel: 5, enemyIsBoss: false }),
    true,
  );
  assert.equal(
    isLogiaImmune({ playerFruitId: 'flame', playerLevel: 9, enemyLevel: 5, enemyIsBoss: false }),
    false,
  );
  assert.equal(
    isLogiaImmune({ playerFruitId: 'flame', playerLevel: 100, enemyLevel: 50, enemyIsBoss: true }),
    false,
  );
  assert.equal(
    isLogiaImmune({ playerFruitId: 'dragon', playerLevel: 100, enemyLevel: 5, enemyIsBoss: false }),
    false,
  );
  assert.equal(
    isLogiaImmune({ playerFruitId: 'flame', playerLevel: 100, enemyLevel: 5, enemyIsBoss: false, enemyHasHaki: true }),
    false,
  );
});

test('Blade fruit grants immunity to regular sword attacks without Haki', () => {
  assert.equal(isBladeImmune({ playerFruitId: 'blade', enemyHasSword: true }), true);
  assert.equal(isBladeImmune({ playerFruitId: 'blade', enemyHasSword: false }), false);
  assert.equal(isBladeImmune({ playerFruitId: 'blade', enemyHasSword: true, enemyHasHaki: true }), false);
  assert.equal(isBladeImmune({ playerFruitId: 'ice', enemyHasSword: true }), false);
});

test('Devil Fruit users drown rapidly in ocean unless flying, in boat, or water-walking', () => {
  assert.equal(
    getWaterDamagePerSec({ fruitId: null, maxHp: 200, canWalkOnWater: false, inBoat: false, isFlying: false }),
    0,
  );
  assert.ok(
    getWaterDamagePerSec({ fruitId: 'flame', maxHp: 200, canWalkOnWater: false, inBoat: false, isFlying: false }) >= 40,
  );
  assert.equal(
    getWaterDamagePerSec({ fruitId: 'flame', maxHp: 200, canWalkOnWater: false, inBoat: true, isFlying: false }),
    0,
  );
  assert.equal(
    getWaterDamagePerSec({ fruitId: 'light', maxHp: 200, canWalkOnWater: false, inBoat: false, isFlying: true }),
    0,
  );
  assert.equal(
    getWaterDamagePerSec({ fruitId: 'kitsune', maxHp: 200, canWalkOnWater: true, inBoat: false, isFlying: false }),
    0,
  );
});

test('boat can move on open ocean but cannot enter island land', () => {
  const starter = ISLANDS[0];
  assert.equal(canMoveBoatTo(starter.x, starter.y, WORLD_SIZE), false);
  assert.equal(canMoveBoatTo(starter.x + starter.radius + 100, starter.y, WORLD_SIZE), true);
  assert.equal(canMoveBoatTo(10, 10, WORLD_SIZE), false);
  assert.ok(findIslandAtPoint(starter.x, starter.y)?.id === 'starter');
});

test('Haki Aura increases attack damage by 20%', () => {
  const base = computeAttackDamage({
    slot: 1,
    stats: { melee: 10, defense: 5, sword: 1, gun: 1, fruit: 1 },
    meleeId: 'combat',
    swordId: null,
    gunId: null,
    fruitId: null,
    auraOn: false,
  });
  const aura = computeAttackDamage({
    slot: 1,
    stats: { melee: 10, defense: 5, sword: 1, gun: 1, fruit: 1 },
    meleeId: 'combat',
    swordId: null,
    gunId: null,
    fruitId: null,
    auraOn: true,
  });
  assert.ok(aura > base);
  assert.equal(aura, Math.round((base * 1.2)));
});

test('leveling grants 3 stat points per level and scales HP/Energy', () => {
  const req = getExpToNext(1);
  const res = applyExpAndLevelUp(1, 0, 0, req + 10);
  assert.equal(res.level, 2);
  assert.equal(res.statPoints, 3);
  assert.equal(res.leveledUpCount, 1);

  const hp1 = computeMaxHp({ melee: 1, defense: 1, sword: 1, gun: 1, fruit: 1 }, 1);
  const hp2 = computeMaxHp({ melee: 1, defense: 10, sword: 1, gun: 1, fruit: 1 }, 1);
  assert.ok(hp2 > hp1);

  const en1 = computeMaxEnergy({ melee: 1, defense: 1, sword: 1, gun: 1, fruit: 1 }, 1);
  const en2 = computeMaxEnergy({ melee: 10, defense: 1, sword: 1, gun: 1, fruit: 1 }, 1);
  assert.ok(en2 > en1);
});

test('gacha RNG produces rarer fruits less frequently than common fruits', () => {
  const counts: Record<string, number> = {};
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4000; i++) {
    const f = rollGachaFruit(rng);
    counts[f.rarity] = (counts[f.rarity] ?? 0) + 1;
  }
  assert.ok((counts.common ?? 0) > (counts.rare ?? 0));
  assert.ok((counts.rare ?? 0) > (counts.mythical ?? 0));
  assert.ok(FRUITS.length >= 12);
});

test('quest progress tracks kills and completes cleanly', () => {
  const q1 = advanceQuestProgress({ questId: 'q_starter_1', progress: 3, requiredCount: 5 }, 'bandit', 'bandit');
  assert.equal(q1.completed, false);
  assert.equal(q1.quest?.progress, 4);

  const q2 = advanceQuestProgress(q1.quest, 'bandit', 'bandit');
  assert.equal(q2.completed, true);
  assert.equal(q2.quest, null);

  const wrong = advanceQuestProgress({ questId: 'q_starter_1', progress: 1, requiredCount: 5 }, 'monkey', 'bandit');
  assert.equal(wrong.quest?.progress, 1);
});

test('stock generator and save round-trip preserve data safely', () => {
  const stock = generateFruitStock(1000, () => 0.2);
  assert.ok(stock.fruitIds.length >= 2);
  assert.ok(stock.refreshAtMs > 1000);

  const save = createNewSave('marine');
  save.level = 12;
  save.fruitId = 'light';
  const loaded = parseSaveData(JSON.stringify(save));
  assert.equal(loaded?.faction, 'marine');
  assert.equal(loaded?.level, 12);
  assert.equal(loaded?.fruitId, 'light');
  assert.equal(parseSaveData('{bad json'), null);
});

test('all 17 Update 30 Sea 1 bosses exist with expected levels and signature skills', () => {
  const expectedBossLevels: Record<string, number> = {
    gorilla_king: 25,
    chef_boss: 55,
    the_saw: 100,
    yeti: 110,
    mob_boss: 120,
    vice_admiral: 130,
    saber_expert: 200,
    warden: 220,
    chief_warden: 230,
    megalo_guard: 240,
    magma_admiral: 350,
    fishman_lord: 425,
    wysper: 500,
    thunder_god: 575,
    cyborg_boss: 675,
    ice_admiral: 700,
    greybeard: 750,
  };
  for (const [id, lv] of Object.entries(expectedBossLevels)) {
    const boss = ENEMY_TYPES.find((e) => e.id === id);
    assert.ok(boss, `missing boss ${id}`);
    assert.equal(boss.isBoss, true, `${id} should be boss`);
    assert.equal(boss.level, lv, `${id} level mismatch`);
    assert.ok(boss.signatureSkill, `${id} should define signatureSkill`);
  }
  const greybeard = ENEMY_TYPES.find((e) => e.id === 'greybeard');
  assert.equal(greybeard?.isRaidBoss, true);
});

test('Starter islands, Mob Island, Haki chances, and all quests reference valid Update 30 enemies', () => {
  const bandit = ENEMY_TYPES.find((e) => e.id === 'bandit');
  const trainee = ENEMY_TYPES.find((e) => e.id === 'trainee');
  const mobBoss = ENEMY_TYPES.find((e) => e.id === 'mob_boss');
  assert.equal(bandit?.islandId, 'starter');
  assert.equal(bandit?.level, 5);
  assert.equal(trainee?.islandId, 'marine_starter');
  assert.equal(trainee?.level, 5);
  assert.equal(mobBoss?.islandId, 'mob_island');

  const milSoldier = ENEMY_TYPES.find((e) => e.id === 'military_soldier');
  const milSpy = ENEMY_TYPES.find((e) => e.id === 'military_spy');
  assert.equal(milSoldier?.hakiChance, 0.5);
  assert.equal(milSpy?.hakiChance, 1);

  const validEnemyIds = new Set(ENEMY_TYPES.map((e) => e.id));
  const validIslandIds = new Set(ISLANDS.map((i) => i.id));
  for (const q of QUESTS) {
    assert.ok(validEnemyIds.has(q.enemyTypeId), `quest ${q.id} references unknown enemy ${q.enemyTypeId}`);
    assert.ok(validIslandIds.has(q.islandId), `quest ${q.id} references unknown island ${q.islandId}`);
  }
});

test('Aura Stage 0-5 scales DR, gates fruit buffs except Dough, and supports hold-to-charge', () => {
  assert.equal(getAuraStage(0), 0);
  assert.equal(getAuraStage(12), 1);
  assert.equal(getAuraStage(35), 2);
  assert.equal(getAuraStage(75), 3);
  assert.equal(getAuraStage(130), 4);
  assert.equal(getAuraStage(210), 5);

  assert.equal(getAuraDamageMult(0), 1.1);
  assert.equal(getAuraDamageMult(1), 1.2);
  assert.equal(getAuraDamageReduction(0), 0);
  assert.equal(getAuraDamageReduction(2), 0.1);
  assert.equal(getAuraDamageReduction(5), 0.3);

  assert.equal(doesAuraBuffAttack(1, null), true);
  assert.equal(doesAuraBuffAttack(2, null), true);
  assert.equal(doesAuraBuffAttack(3, null), true);
  assert.equal(doesAuraBuffAttack(4, 'dough'), true);
  assert.equal(doesAuraBuffAttack(4, 'flame'), false);
  assert.equal(doesAuraBuffAttack(4, 'ice'), false);
  assert.equal(doesAuraBuffAttack(4, 'light'), false);

  const stats = { melee: 10, defense: 5, sword: 10, gun: 10, fruit: 10 };
  const flameNoAura = computeAttackDamage({ slot: 4, stats, meleeId: 'combat', swordId: null, gunId: null, fruitId: 'flame', auraOn: false, auraStage: 5 });
  const flameWithAura = computeAttackDamage({ slot: 4, stats, meleeId: 'combat', swordId: null, gunId: null, fruitId: 'flame', auraOn: true, auraStage: 5 });
  assert.equal(flameWithAura, flameNoAura, 'Flame fruit should not be buffed by Aura');

  const doughNoAura = computeAttackDamage({ slot: 4, stats, meleeId: 'combat', swordId: null, gunId: null, fruitId: 'dough', auraOn: false, auraStage: 5 });
  const doughWithAura = computeAttackDamage({ slot: 4, stats, meleeId: 'combat', swordId: null, gunId: null, fruitId: 'dough', auraOn: true, auraStage: 5 });
  assert.equal(doughWithAura, Math.round(doughNoAura * 1.2), 'Dough fruit should be buffed by Aura');

  const swordBase = computeAttackDamage({ slot: 2, stats, meleeId: 'combat', swordId: 'katana', gunId: null, fruitId: null, auraOn: false, chargeRatio: 0 });
  const swordCharged = computeAttackDamage({ slot: 2, stats, meleeId: 'combat', swordId: 'katana', gunId: null, fruitId: null, auraOn: false, chargeRatio: 1 });
  assert.equal(swordCharged, Math.round(swordBase * 1.35), 'Full hold-to-charge should grant +35% damage');
});

test('Instinct Lv.1-7 scales max dodges, dodge costs, and vision radius cleanly', () => {
  assert.equal(getInstinctLevel(0), 1);
  assert.equal(getInstinctLevel(10), 2);
  assert.equal(getInstinctLevel(200), 6);
  assert.equal(getInstinctLevel(2824), 7);

  assert.equal(getInstinctMaxDodges(1), 2);
  assert.equal(getInstinctMaxDodges(7), 8);
  assert.equal(getInstinctMaxDodges(99), 8);

  assert.equal(getInstinctDodgeCost(false), 0.5);
  assert.equal(getInstinctDodgeCost(true), 1);

  assert.equal(getInstinctVisionRadius(0), 620);
  assert.equal(getInstinctVisionRadius(5000), 1300);
  assert.equal(getInstinctVisionRadius(9999), 1300);
});

test('NPC safe zone protects players near Quest Givers and Shop NPCs from aggro', () => {
  const npcs = [
    { x: 1000, y: 1000, kind: 'quest' },
    { x: 1500, y: 1000, kind: 'fruit_dealer' },
  ];
  assert.equal(isPlayerInNpcSafeZone(1000 + NPC_SAFE_RADIUS_QUEST - 10, 1000, npcs), true);
  assert.equal(isPlayerInNpcSafeZone(1000 + NPC_SAFE_RADIUS_QUEST + 30, 1000, npcs), false);
  assert.equal(isPlayerInNpcSafeZone(1500, 1000 + NPC_SAFE_RADIUS_OTHER - 5, npcs), true);
  assert.equal(isPlayerInNpcSafeZone(1500, 1000 + NPC_SAFE_RADIUS_OTHER + 25, npcs), false);
  assert.equal(isPlayerInNpcSafeZone(2000, 2000, npcs), false);
});
