import type { AuraSkinId, PlayerSaveData } from './types';

export const ALLOWED_AURA_SKINS: ReadonlySet<AuraSkinId> = new Set([
  'obsidian',
  'pure_red',
  'winter_sky',
  'snow_white',
  'azure',
]);

export interface NormalizedAccountInput {
  valid: boolean;
  email: string;
  usernameKey: string;
  displayName: string;
  isSyntheticEmail: boolean;
  error?: string;
}

/**
 * Strips Vietnamese diacritics cleanly so usernames like "Luffy Hải Tặc"
 * map deterministically to a valid lowercase auth email slug.
 */
function toAsciiSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .replace(/^[._-]+|[._-]+$/g, '');
}

export function normalizeUsernameInput(rawInput: string): NormalizedAccountInput {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      email: '',
      usernameKey: '',
      displayName: '',
      isSyntheticEmail: false,
      error: 'Vui lòng nhập tên tài khoản hoặc email.',
    };
  }

  if (trimmed.includes('@')) {
    const lowerEmail = trimmed.toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lowerEmail);
    if (!emailOk || lowerEmail.length > 64) {
      return {
        valid: false,
        email: '',
        usernameKey: '',
        displayName: '',
        isSyntheticEmail: false,
        error: 'Địa chỉ email không hợp lệ.',
      };
    }
    const prefix = trimmed.split('@')[0].slice(0, 32) || 'Player';
    const key = lowerEmail.replace(/[^a-z0-9_.@-]/g, '').slice(0, 64);
    return {
      valid: true,
      email: lowerEmail,
      usernameKey: key,
      displayName: prefix,
      isSyntheticEmail: false,
    };
  }

  if (trimmed.length < 3) {
    return {
      valid: false,
      email: '',
      usernameKey: '',
      displayName: '',
      isSyntheticEmail: true,
      error: 'Tên tài khoản cần ít nhất 3 ký tự.',
    };
  }
  if (trimmed.length > 24) {
    return {
      valid: false,
      email: '',
      usernameKey: '',
      displayName: '',
      isSyntheticEmail: true,
      error: 'Tên tài khoản tối đa 24 ký tự.',
    };
  }

  const slug = toAsciiSlug(trimmed);
  if (slug.length < 3) {
    return {
      valid: false,
      email: '',
      usernameKey: '',
      displayName: '',
      isSyntheticEmail: true,
      error: 'Tên tài khoản cần ít nhất 3 chữ cái không dấu hoặc số.',
    };
  }

  const safeSlug = slug.slice(0, 32);
  return {
    valid: true,
    email: `${safeSlug}@grandsea.local`,
    usernameKey: safeSlug,
    displayName: trimmed.slice(0, 32),
    isSyntheticEmail: true,
  };
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeIdArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item.length >= 1 && item.length <= 64) {
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

function sanitizeOptionalId(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const clean = val.trim();
  if (!clean || clean.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(clean)) return null;
  return clean;
}

/**
 * Guarantees exact 33-key PlayerSaveData shape and bounds matching firestore.rules
 * so cloud writes never include shadow fields, NaN, undefined, or unbounded arrays.
 */
export function sanitizeSaveForCloud(raw: PlayerSaveData): PlayerSaveData {
  const mastery: Record<string, number> = {};
  if (raw.mastery && typeof raw.mastery === 'object') {
    let count = 0;
    for (const [k, v] of Object.entries(raw.mastery)) {
      if (count >= 80) break;
      if (typeof k === 'string' && k.length >= 1 && k.length <= 64) {
        mastery[k] = typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1000, Number(v.toFixed(2)))) : 1;
        count += 1;
      }
    }
  }
  if (Object.keys(mastery).length === 0) {
    mastery.combat = 1;
  }

  const slot = clampNum(raw.equippedSlot, 1, 1, 4) as 1 | 2 | 3 | 4;
  const auraSkin: AuraSkinId = ALLOWED_AURA_SKINS.has(raw.auraSkin) ? raw.auraSkin : 'obsidian';
  const activeQuest =
    raw.activeQuest &&
    typeof raw.activeQuest === 'object' &&
    typeof raw.activeQuest.questId === 'string' &&
    raw.activeQuest.questId.length >= 1 &&
    raw.activeQuest.questId.length <= 64
      ? {
          questId: raw.activeQuest.questId,
          progress: clampNum(raw.activeQuest.progress, 0, 0, 1000),
          requiredCount: clampNum(raw.activeQuest.requiredCount, 1, 1, 1000),
        }
      : null;

  const unlockedMelees = sanitizeIdArray(raw.unlockedMelees, 20) as PlayerSaveData['unlockedMelees'];
  if (unlockedMelees.length === 0) unlockedMelees.push('combat');

  return {
    version: clampNum(raw.version, 1, 1, 10),
    faction: raw.faction === 'marine' ? 'marine' : 'pirate',
    level: clampNum(raw.level, 1, 1, 1000),
    exp: clampNum(raw.exp, 0, 0, 100_000_000),
    beli: clampNum(raw.beli, 0, 0, 1_000_000_000),
    bounty: clampNum(raw.bounty, 0, 0, 1_000_000_000),
    statPoints: clampNum(raw.statPoints, 0, 0, 5000),
    stats: {
      melee: clampNum(raw.stats?.melee, 1, 1, 2600),
      defense: clampNum(raw.stats?.defense, 1, 1, 2600),
      sword: clampNum(raw.stats?.sword, 1, 1, 2600),
      gun: clampNum(raw.stats?.gun, 1, 1, 2600),
      fruit: clampNum(raw.stats?.fruit, 1, 1, 2600),
    },
    equippedSlot: slot,
    meleeId:
      typeof raw.meleeId === 'string' && raw.meleeId.length >= 1 && raw.meleeId.length <= 40
        ? raw.meleeId
        : 'combat',
    unlockedMelees,
    swordId: sanitizeOptionalId(raw.swordId),
    unlockedSwords: sanitizeIdArray(raw.unlockedSwords, 40),
    gunId: sanitizeOptionalId(raw.gunId),
    unlockedGuns: sanitizeIdArray(raw.unlockedGuns, 40),
    fruitId: sanitizeOptionalId(raw.fruitId),
    storedFruits: sanitizeIdArray(raw.storedFruits, 40),
    mastery,
    hasAura: Boolean(raw.hasAura),
    hasInstinct: Boolean(raw.hasInstinct),
    hasAirJump: Boolean(raw.hasAirJump),
    auraOn: Boolean(raw.auraOn),
    auraXp: clampNum(raw.auraXp, 0, 0, 1_000_000),
    auraSkin,
    instinctOn: Boolean(raw.instinctOn),
    instinctXp: clampNum(raw.instinctXp, 0, 0, 1_000_000),
    respawnIslandId:
      typeof raw.respawnIslandId === 'string' &&
      raw.respawnIslandId.length >= 1 &&
      raw.respawnIslandId.length <= 64
        ? raw.respawnIslandId
        : 'starter',
    secretsSolved: Boolean(raw.secretsSolved),
    x: clampNum(raw.x, 2000, 0, 20000),
    y: clampNum(raw.y, 10000, 0, 20000),
    activeQuest,
    totalKills: clampNum(raw.totalKills, 0, 0, 10_000_000),
    bossesDefeated: sanitizeIdArray(raw.bossesDefeated, 40),
  };
}
