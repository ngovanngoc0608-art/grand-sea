import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUsernameInput, sanitizeSaveForCloud } from './accountHelpers';
import { createNewSave } from './rules';

test('normalizeUsernameInput converts Vietnamese usernames to safe auth email and preserves displayName', () => {
  const res = normalizeUsernameInput('Luffy Hải Tặc');
  assert.equal(res.valid, true);
  assert.equal(res.displayName, 'Luffy Hải Tặc');
  assert.equal(res.usernameKey, 'luffyhaitac');
  assert.equal(res.email, 'luffyhaitac@grandsea.local');
  assert.equal(res.isSyntheticEmail, true);
});

test('normalizeUsernameInput accepts regular emails and rejects invalid/short inputs', () => {
  const email = normalizeUsernameInput('Captain@Example.com');
  assert.equal(email.valid, true);
  assert.equal(email.email, 'captain@example.com');
  assert.equal(email.isSyntheticEmail, false);

  assert.equal(normalizeUsernameInput('ab').valid, false);
  assert.equal(normalizeUsernameInput('   ').valid, false);
  assert.equal(normalizeUsernameInput('bad@email').valid, false);
  assert.equal(normalizeUsernameInput('a'.repeat(25)).valid, false);
});

test('sanitizeSaveForCloud strips shadow fields, clamps ranges, and bounds arrays', () => {
  const base = createNewSave('pirate') as ReturnType<typeof createNewSave> & { isAdmin?: boolean };
  base.isAdmin = true;
  base.level = 9999;
  base.beli = -50;
  base.storedFruits = Array.from({ length: 55 }, (_, i) => `fruit_${i}`);
  base.stats.melee = 5000;
  base.swordId = 'bad id!!';

  const clean = sanitizeSaveForCloud(base);
  assert.equal('isAdmin' in clean, false, 'shadow field must be stripped');
  assert.equal(clean.level, 1000);
  assert.equal(clean.beli, 0);
  assert.equal(clean.storedFruits.length, 40);
  assert.equal(clean.stats.melee, 2600);
  assert.equal(clean.swordId, null);
  assert.equal(Object.keys(clean).length, 33);
});
