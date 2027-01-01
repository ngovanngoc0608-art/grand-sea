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
  findIslandAtPoint,
  generateFruitStock,
  getBoatCost,
  getExpToNext,
  getWaterDamagePerSec,
  isBladeImmune,
  isLogiaImmune,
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

test('all 14 Sea 1 islands are defined inside world bounds', () => {
  assert.equal(ISLANDS.length, 14);
  for (const isl of ISLANDS) {
    assert.ok(isl.x - isl.radius > 0 && isl.x + isl.radius < WORLD_SIZE, `${isl.id} x bounds`);
    assert.ok(isl.y - isl.radius > 0 && isl.y + isl.radius < WORLD_SIZE, `${isl.id} y bounds`);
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

test('Starter Island, Haki chances, and all quests reference valid Update 30 enemies', () => {
  const starterMobs = ENEMY_TYPES.filter((e) => e.islandId === 'starter');
  const bandit = starterMobs.find((e) => e.id === 'bandit');
  const trainee = starterMobs.find((e) => e.id === 'trainee');
  assert.equal(bandit?.level, 5);
  assert.equal(trainee?.level, 5);

  const milSoldier = ENEMY_TYPES.find((e) => e.id === 'military_soldier');
  const milSpy = ENEMY_TYPES.find((e) => e.id === 'military_spy');
  assert.equal(milSoldier?.hakiChance, 0.5);
  assert.equal(milSpy?.hakiChance, 1);

  const validEnemyIds = new Set(ENEMY_TYPES.map((e) => e.id));
  for (const q of QUESTS) {
    assert.ok(validEnemyIds.has(q.enemyTypeId), `quest ${q.id} references unknown enemy ${q.enemyTypeId}`);
  }
});
