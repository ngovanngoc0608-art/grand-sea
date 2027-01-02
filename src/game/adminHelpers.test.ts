import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_INFINITE_BELI,
  ADMIN_MAX_LEVEL,
  ADMIN_MAX_STAT_VALUE,
  createDefaultAdminCheats,
  hasAnyAdminCheatActive,
  verifyAdminPasscode,
} from './adminHelpers';
import { sanitizeSaveForCloud } from './accountHelpers';
import { createNewSave } from './rules';

test('verifyAdminPasscode accepts configured passcode and rejects wrong inputs', () => {
  assert.equal(verifyAdminPasscode('060815'), true);
  assert.equal(verifyAdminPasscode(' 060815 '), true);
  assert.equal(verifyAdminPasscode(''), false);
  assert.equal(verifyAdminPasscode('060814'), false);
  assert.equal(verifyAdminPasscode('123456'), false);
  assert.equal(verifyAdminPasscode('admin'), false);
});

test('admin defaults start disabled and detect active toggles cleanly', () => {
  const cheats = createDefaultAdminCheats();
  assert.equal(hasAnyAdminCheatActive(cheats), false);
  assert.equal(hasAnyAdminCheatActive({ ...cheats, infiniteHp: true }), true);
  assert.equal(hasAnyAdminCheatActive({ ...cheats, infiniteEnergy: true }), true);
  assert.equal(hasAnyAdminCheatActive({ ...cheats, infiniteBeli: true }), true);
});

test('admin max values remain within cloud save sanitization bounds', () => {
  const save = createNewSave('pirate');
  save.level = ADMIN_MAX_LEVEL;
  save.beli = ADMIN_INFINITE_BELI;
  save.stats = {
    melee: ADMIN_MAX_STAT_VALUE,
    defense: ADMIN_MAX_STAT_VALUE,
    sword: ADMIN_MAX_STAT_VALUE,
    gun: ADMIN_MAX_STAT_VALUE,
    fruit: ADMIN_MAX_STAT_VALUE,
  };
  const clean = sanitizeSaveForCloud(save);
  assert.equal(clean.level, ADMIN_MAX_LEVEL);
  assert.equal(clean.beli, ADMIN_INFINITE_BELI);
  assert.equal(clean.stats.fruit, ADMIN_MAX_STAT_VALUE);
});
