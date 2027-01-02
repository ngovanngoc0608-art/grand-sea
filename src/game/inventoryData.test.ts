import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DRAGON_CHROMATIC_PALETTES,
  MAX_FRUIT_STORAGE_CAP,
  addFruitCopyToStorage,
  addUniqueItem,
  computeBuildBonuses,
  createDefaultExtendedInventory,
  getDragonTierFromFury,
  getKitsuneTailsCount,
  increaseFruitStorageCap,
  removeFruitCopyFromStorage,
} from './inventoryData';

test('fruit storage defaults to 1 per fruit and stacks up to 999 with Gamepass upgrades', () => {
  const inv = createDefaultExtendedInventory();
  assert.equal(inv.fruitStorageCap, 1);

  const first = addFruitCopyToStorage(inv, 'dragon');
  assert.equal(first.ok, true);
  assert.equal(first.nextCount, 1);

  const dup = addFruitCopyToStorage(inv, 'dragon');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'storage_full');

  increaseFruitStorageCap(inv, 2);
  assert.equal(inv.fruitStorageCap, 3);
  assert.equal(addFruitCopyToStorage(inv, 'dragon').nextCount, 2);
  assert.equal(addFruitCopyToStorage(inv, 'dragon').nextCount, 3);
  assert.equal(addFruitCopyToStorage(inv, 'dragon').ok, false);

  assert.equal(removeFruitCopyFromStorage(inv, 'dragon'), 2);
  increaseFruitStorageCap(inv, 5000);
  assert.equal(inv.fruitStorageCap, MAX_FRUIT_STORAGE_CAP);
});

test('weapons and accessories allow strictly 1 unique copy each', () => {
  const first = addUniqueItem(['black_cape'], 'kitsune_mask');
  assert.equal(first.added, true);
  assert.deepEqual(first.list, ['black_cape', 'kitsune_mask']);

  const dup = addUniqueItem(first.list, 'kitsune_mask');
  assert.equal(dup.added, false);
  assert.equal(dup.list.length, 2);
});

test('Dragon Rework fury tiers and Kitsune 3-tail progression behave accurately', () => {
  assert.equal(getDragonTierFromFury(25), 'none');
  assert.equal(getDragonTierFromFury(40), 'hybrid');
  assert.equal(getDragonTierFromFury(99), 'hybrid');
  assert.equal(getDragonTierFromFury(100), 'full');

  assert.equal(getKitsuneTailsCount(10), 0);
  assert.equal(getKitsuneTailsCount(34), 1);
  assert.equal(getKitsuneTailsCount(67), 2);
  assert.equal(getKitsuneTailsCount(100), 3);

  assert.equal(Object.keys(DRAGON_CHROMATIC_PALETTES).length, 5);
});

test('build bonuses sum equipped accessory, trinket, and race stats', () => {
  const inv = createDefaultExtendedInventory();
  inv.equippedAccessoryId = 'dragon_mantle';
  inv.equippedTrinketId = 'azure_fox_bead';
  inv.raceId = 'ghoul';
  const b = computeBuildBonuses(inv);
  assert.equal(b.hp, 600);
  assert.equal(b.energy, 580);
  assert.equal(b.damagePct, 30);
  assert.equal(b.speedPct, 20);
});
